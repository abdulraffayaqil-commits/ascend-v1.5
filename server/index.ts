import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import db from './db';
import { seedMissions, seedAchievements } from './seeder';
import { computeLevel, computeRank, computeMultiplier, LEVEL_CURVE } from './xp_engine';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';

// Migrations for V1 release
db.exec('PRAGMA foreign_keys = ON');
// Reset stats that were initialized at 10 to 0
db.exec('UPDATE stats SET strength=0, intelligence=0, discipline=0, endurance=0, wealth=0, aura=0 WHERE strength=10 AND intelligence=10 AND discipline=10 AND endurance=10 AND wealth=10 AND aura=10');

// ensure DB has initial missions
seedMissions();
seedAchievements();

// migrations
try {
  db.exec('ALTER TABLE user_missions ADD COLUMN proof_text TEXT');
} catch(e) {}

try {
  db.exec('ALTER TABLE user_missions ADD COLUMN proof_image TEXT');
} catch(e) {}

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(cors());

const JWT_SECRET = process.env.JWT_SECRET || randomUUID();
if (!process.env.JWT_SECRET) {
  console.warn("WARNING: JWT_SECRET environment variable is not defined! Using a random secret. Sessions will not persist across restarts.");
}

// JWT Middleware
function auth(req: any, res: any, next: any) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const verified = jwt.verify(token, JWT_SECRET) as { id: string; is_admin: number };
    req.user = verified;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ------ AUTHENTICATION ------

app.post('/api/auth/signup', (req, res) => {
  const { email, password } = req.body;
  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ error: 'Email already exists' });
    
    const hash = bcrypt.hashSync(password, 10);
    const userId = randomUUID();
    
    // Default class 'jack', username to email prefix temporarily. Complete in onboarding.
    const username = email.split('@')[0] + Math.floor(Math.random() * 1000);
    
    db.prepare(`
      INSERT INTO users (id, username, email, password_hash, class)
      VALUES (?, ?, ?, ?, 'jack')
    `).run(userId, username, email, hash);
    
    db.prepare('INSERT INTO stats (user_id) VALUES (?)').run(userId);
    
    const token = jwt.sign({ id: userId, is_admin: 0 }, JWT_SECRET);
    res.json({ token, user: { id: userId, email } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/signin', (req, res) => {
  const { email, password } = req.body;
  try {
    const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    
    if (!bcrypt.compareSync(password, user.password_hash)) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    
    const token = jwt.sign({ id: user.id, is_admin: user.is_admin }, JWT_SECRET);
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/me', auth, (req: any, res) => {
  const userId = req.user.id;
  const user: any = db.prepare('SELECT id, username, email, class, xp, level, rank, current_streak, best_streak, last_completed_date, streak_multiplier, is_admin FROM users WHERE id = ?').get(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  const stats = db.prepare('SELECT * FROM stats WHERE user_id = ?').get(userId);
  const onboarding = db.prepare('SELECT * FROM fitness_assessments WHERE user_id = ?').get(userId);
  
  const currentLevelXp = LEVEL_CURVE[user.level] || 0;
  const nextLevelXp = LEVEL_CURVE[user.level + 1] || currentLevelXp;
  user.xpToNextLevel = nextLevelXp - currentLevelXp;
  user.xpInCurrentLevel = user.xp - currentLevelXp;
  user.nextLevelXp = nextLevelXp;
  
  const aiProfile: any = db.prepare('SELECT * FROM user_ai_profile WHERE user_id = ?').get(userId);

  let aiFeedback = "Your journey begins. Stick to the protocol.";
  if (user.current_streak > 0) {
     if (user.current_streak >= 7) {
        aiFeedback = `Outstanding consistency. 7-day streak achieved. Increasing difficulty soon.`;
     } else if (user.current_streak >= 3) {
        aiFeedback = `Momentum is building. Your discipline is improving steadily.`;
     } else {
        aiFeedback = `You're on the board. Keep the streak going.`;
     }
  } else {
     if (user.level > 1) {
        aiFeedback = `You broke your streak. Mission difficulty adjusted. Get back to baseline.`;
     }
  }

  // Calculate completed missions count for achievements
  const missionsCompletedCountStmt = db.prepare('SELECT COUNT(*) as c FROM user_missions WHERE user_id = ? AND completed = 1').get(userId) as any;
  const missionsCompleted = missionsCompletedCountStmt ? missionsCompletedCountStmt.c : 0;
  
  // Determine earned achievements
  const allAchievements = db.prepare('SELECT * FROM achievements').all() as any[];
  const myAchievements = db.prepare('SELECT achievement_id FROM user_achievements WHERE user_id = ?').all(userId).map((r: any) => r.achievement_id);
  
  const newlyUnlocked: string[] = [];
  
  db.transaction(() => {
    for (const a of allAchievements) {
      if (!myAchievements.includes(a.id)) {
        let unlocked = false;
        if (a.requirement_type === 'level' && user.level >= a.requirement_value) unlocked = true;
        if (a.requirement_type === 'streak' && user.current_streak >= a.requirement_value) unlocked = true;
        if (a.requirement_type === 'xp' && user.xp >= a.requirement_value) unlocked = true;
        if (a.requirement_type === 'missions_completed' && missionsCompleted >= a.requirement_value) unlocked = true;
        
        if (unlocked) {
          db.prepare('INSERT INTO user_achievements (id, user_id, achievement_id) VALUES (?, ?, ?)').run(randomUUID(), userId, a.id);
          newlyUnlocked.push(a.id);
          myAchievements.push(a.id);
        }
      }
    }
  })();
  
  const fullAchievements = allAchievements.map(a => ({
    ...a,
    unlocked: myAchievements.includes(a.id)
  }));
  
  res.json({ user, stats, has_onboarded: !!onboarding, achievements: fullAchievements, newlyUnlocked, aiProfile, aiFeedback });
});

// ------ ONBOARDING ------

app.post('/api/onboarding', auth, (req: any, res) => {
  const userId = req.user.id;
  const { username, preferredClass, experience, intent, goal, subGoal, constraints } = req.body;
  
  try {
    const existingUser = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, userId);
    if (existingUser) return res.status(400).json({ error: 'Username already taken' });

    db.transaction(() => {
      db.prepare('UPDATE users SET username = ?, class = ? WHERE id = ?').run(username, preferredClass, userId);
      
      const hasAssessment = db.prepare('SELECT user_id FROM fitness_assessments WHERE user_id = ?').get(userId);
      if (hasAssessment) {
         db.prepare(`UPDATE fitness_assessments SET experience_level=? WHERE user_id=?`)
           .run(experience, userId);
      } else {
         db.prepare(`INSERT INTO fitness_assessments (user_id, primary_goal, experience_level, equipment, workout_frequency) VALUES (?, '', ?, '', '')`)
           .run(userId, experience);
      }

      // Upsert AI Profile
      const hasAiProfile = db.prepare('SELECT user_id FROM user_ai_profile WHERE user_id = ?').get(userId);
      if (hasAiProfile) {
        db.prepare(`UPDATE user_ai_profile SET intent=?, goal=?, sub_goal=?, constraints=?, experience_level=? WHERE user_id=?`)
          .run(intent || '', goal || '', subGoal || '', constraints || '', experience || '', userId);
      } else {
        db.prepare(`INSERT INTO user_ai_profile (user_id, intent, goal, sub_goal, constraints, experience_level) VALUES (?, ?, ?, ?, ?, ?)`)
          .run(userId, intent || '', goal || '', subGoal || '', constraints || '', experience || '');
      }
    })();
    
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ------ MISSIONS ------

function getTodayString() {
  return new Date().toISOString().split('T')[0];
}

async function assignDailyMissions(userId: string) {
  const today = getTodayString();
  const existing = db.prepare('SELECT COUNT(*) as c FROM user_missions WHERE user_id = ? AND assigned_date = ?').get(userId, today) as any;
  if (existing.c > 0) return;

  const user: any = db.prepare('SELECT class, level, current_streak FROM users WHERE id = ?').get(userId);
  const lvl = user.level || 1;
  const streak = user.current_streak || 0;
  const ctype = user.class || 'jack';
  const dayOfWeek = new Date().getDay(); // 0 = Sunday, 1 = Monday...

  const aiProfile: any = db.prepare('SELECT * FROM user_ai_profile WHERE user_id = ?').get(userId);
  
  const missionsToAssign: any[] = [];
  const baseXP = 50 + (lvl * 5);
  const reqXP = 80 + (lvl * 5);

  if (aiProfile && process.env.GEMINI_API_KEY) {
    try {
      // V1.5 AI PERSONALIZED MISSION ENGINE
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      let archetypeInstructions = "";
      if (ctype === 'physical') {
         if (aiProfile.goal.includes('Goku')) archetypeInstructions = `CHARACTER ARCHETYPE: GOKU. YOU MUST STRICTLY ASSIGN THESE EXACT EXERCISES (adjust volume for level): Push-ups, Squats, Jump Squats, Shadowboxing (fast pace), Plank (max hold), High Knees (cardio burst). Do NOT invent other exercises. Rule: Push past limits. Stats: endurance, discipline, aura.`;
         else if (aiProfile.goal.includes('Toji')) archetypeInstructions = `CHARACTER ARCHETYPE: TOJI. YOU MUST STRICTLY ASSIGN THESE EXACT EXERCISES (adjust volume for level): Slow Push-ups (perfect form), Pull-ups (or negatives), Dead Hang, Lunges, Silent Movement Drill, Core Hold (L-sit / plank). Do NOT invent other exercises. Rule: Silent and controlled movement. Stats: strength, discipline.`;
         else if (aiProfile.goal.includes('Garou')) archetypeInstructions = `CHARACTER ARCHETYPE: GAROU. YOU MUST STRICTLY ASSIGN THESE EXACT EXERCISES (adjust volume for level): Burpees, Shadowboxing, Explosive Fast Squats, Explosive Push-ups, Fight movement drills, Sprints. Do NOT invent other exercises. Rule: Push until failure. Stats: endurance, aura.`;
         else if (aiProfile.goal.includes('Zoro')) archetypeInstructions = `CHARACTER ARCHETYPE: ZORO. YOU MUST STRICTLY ASSIGN THESE EXACT EXERCISES (adjust volume for level): Slow Push-ups, Slow Squats, One-leg balance, Core stability, Shadow Sword Training, Walking endurance with straight posture. Do NOT invent other exercises. Rule: Zero distraction training. Stats: discipline, strength, aura.`;
         else if (aiProfile.goal.includes('Baki')) archetypeInstructions = `CHARACTER ARCHETYPE: BAKI. YOU MUST STRICTLY ASSIGN THESE EXACT EXERCISES (adjust volume for level): Freestyle Push-ups, Squats, Burpees, Chaos Shadowboxing, Reaction training, Max effort holds, Stretch/pain tolerance. Do NOT invent other exercises. Rule: Embrace discomfort. Stats: endurance, intelligence.`;
         else archetypeInstructions = `PATH: PHYSICAL. Generate a structural workout covering: push-ups, squats, resistance training, mobility, and endurance.`;
      } else if (ctype === 'wealthy') {
         archetypeInstructions = `PATH: WEALTH BUILDER. You MUST generate EXACTLY 4 daily tasks, ONE OF EACH OF THESE TYPES (adjust difficulty to user level):
1. Vision task (e.g. Write 1 problem in your environment and 1 solution idea, or study new tech).
2. Efficiency task (e.g. Improve 1 daily routine, or plan to automate a task).
3. Scaling task (e.g. Think how a small idea can reach 100 people, or study scalability).
4. Discipline task (e.g. Track spending today, or delay one impulse purchase).`;
      } else if (ctype === 'scholar') {
         archetypeInstructions = `PATH: SCHOLAR. You MUST generate EXACTLY 4 daily tasks covering:
1. Reading assignment based on their goal.
2. Note-taking / comprehension task.
3. Syllabus / material study.
4. Problem solving / application of knowledge.`;
      } else if (ctype === 'tech') {
         archetypeInstructions = `PATH: TECH ENGINEER. You MUST generate EXACTLY 4 daily tasks covering:
1. A coding / implementation task.
2. Debugging / code review / refactoring.
3. Building or planning a small feature constraint.
4. Learning a new framework / language concept.`;
      } else if (ctype === 'fighter') {
         archetypeInstructions = `PATH: FIGHTER. You MUST generate EXACTLY 4 daily tasks covering:
1. Shadowboxing / technique visualization.
2. Footwork drills.
3. Physical conditioning.
4. Reaction / timing drills.`;
      } else if (ctype === 'jack') {
         archetypeInstructions = `PATH: JACK OF ALL TRADES. You MUST generate EXACTLY 4 daily tasks:
1. One physical task.
2. One mental task.
3. One skill-building task.
4. One discipline/habit task.`;
      }

      const prompt = `You are the ASCEND AI Mission Generator.
      User Profile:
      Path: ${ctype}
      Level: ${lvl}
      Streak: ${streak}
      Intent: ${aiProfile.intent}
      Primary Goal: ${aiProfile.goal}
      Sub-goal: ${aiProfile.sub_goal}
      Constraints: ${aiProfile.constraints}
      Experience Level: ${aiProfile.experience_level}

      ${archetypeInstructions}

      Generate a customized daily protocol for today. 
      Missions MUST be extremely straightforward and easy to understand.
      For the "title" of each mission, you MUST use the exact format "Action: Amount" (e.g. "Push-Ups: 10", "Steps: 10000", "Meditation: 5 min", "Coding: 1 hour", "Reading: 10 pages"). DO NOT use long descriptive titles.
      Use the "description" field for any additional small details or rules.
      Missions must match the path exactly and adhere to user constraints (e.g. time, equipment).
      If streak >= 7, make missions slightly more challenging and rewarding.
      If streak == 0, keep tasks accessible to build momentum.
      Return exactly in JSON format specified.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              missions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    xp: { type: Type.INTEGER },
                    difficulty: { type: Type.STRING },
                    type: { type: Type.STRING, description: "e.g., strength, intelligence, endurance, aura, wealth, discipline" },
                    isRequired: { type: Type.BOOLEAN }
                  },
                  required: ["title", "description", "xp", "difficulty", "type", "isRequired"]
                }
              }
            },
            required: ["missions"]
          }
        }
      });

      const parsed = JSON.parse(response.text.trim());
      
      // Save original generation log
      db.prepare('INSERT OR IGNORE INTO ai_missions (id, user_id, date, missions_json) VALUES (?, ?, ?, ?)')
        .run(randomUUID(), userId, today, response.text.trim());

      let i = 0;
      for (const m of parsed.missions) {
        missionsToAssign.push({
          id: `ai_${userId}_${today}_${i}`,
          class_type: ctype,
          title: m.title,
          description: m.description + ` [${m.difficulty}]`,
          xp_reward: m.xp,
          stat_target: ['strength', 'intelligence', 'endurance', 'aura', 'wealth', 'discipline'].includes(m.type) ? m.type : 'aura',
          stat_amount: 1,
          is_required: m.isRequired ? 1 : 0
        });
        i++;
      }
    } catch (e) {
      console.error("AI Generation failed, falling back to static missions", e);
      fallbackStaticMissions(ctype, lvl, dayOfWeek, reqXP, baseXP, missionsToAssign);
    }
  } else {
    fallbackStaticMissions(ctype, lvl, dayOfWeek, reqXP, baseXP, missionsToAssign);
  }

  db.transaction(() => {
    const insertMissingMission = db.prepare(`
      INSERT OR IGNORE INTO missions (id, class_type, title, description, xp_reward, stat_target, stat_amount, is_required, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const insertUm = db.prepare('INSERT INTO user_missions (id, user_id, mission_id, assigned_date) VALUES (?, ?, ?, ?)');

    for (const m of missionsToAssign) {
       insertMissingMission.run(m.id, m.class_type, m.title, m.description, m.xp_reward, m.stat_target, m.stat_amount, m.is_required);
       insertUm.run(randomUUID(), userId, m.id, today);
    }
  })();
}

function fallbackStaticMissions(ctype: string, lvl: number, dayOfWeek: number, reqXP: number, baseXP: number, missionsToAssign: any[]) {
  const mIdCore = `${ctype}_core_${lvl}`;
  const mIdRot = `${ctype}_rot_${dayOfWeek}_${lvl}`;
  const sideIdx = Math.floor(Math.random() * 3);
  const mIdSide = `${ctype}_side_${sideIdx}_${lvl}`;

  const TEMPLATES: any = {
    'wealthy': {
      core: { title: 'Wealth Core Protocol', desc: 'Start a conversation with 1 new person, 1 execution task, 30 min focused work.', stat: 'wealth' },
      rot: {
        1: { title: 'Conversation & Ideation', desc: 'Start a conversation with 1 new person, watch 20m of business/sales content, write 3 business ideas.', stat: 'intelligence' },
        2: { title: 'Negotiation & Analysis', desc: 'Practice negotiation for 10m, read 5 pages of a business book, analyze one successful company.', stat: 'intelligence' },
        3: { title: 'Pitching & Perception', desc: 'Create a simple offer, pitch an idea to someone, improve your LinkedIn/profile.', stat: 'aura' },
        4: { title: 'Copywriting & Market', desc: 'Learn copywriting for 20m, write a sales message, research a market.', stat: 'intelligence' },
        5: { title: 'Outreach & Content', desc: 'Outreach to 5 people, create 1 piece of content, study marketing.', stat: 'wealth' },
        6: { title: 'Project Execution', desc: 'Build or improve a project, track income opportunities, learn persuasion.', stat: 'wealth' },
        0: { title: 'Review & Targets', desc: 'Review week, journal lessons, set next week\'s targets.', stat: 'discipline' }
      },
      side: [
        { title: 'Confidence Alpha', desc: 'Record yourself speaking for 2 minutes to practice confidence.', stat: 'aura' },
        { title: 'Leadership Step', desc: 'Take charge of and organize one small event or initiative today.', stat: 'aura' },
        { title: 'Opportunity Radar', desc: 'Find and document one entirely new business idea.', stat: 'intelligence' }
      ]
    },
    'physical': {
      core: { title: 'Physical Core Protocol', desc: `${20 + lvl*2} pushups, ${20 + lvl} squats, 1 plank (${30 + lvl*5} sec), 10-20 min walk/run.`, stat: 'endurance' },
      rot: {
        1: { title: 'Push Workout', desc: 'Focus on chest, shoulders, and triceps. Max reps across 3 sets.', stat: 'strength' },
        2: { title: 'Pull Workout', desc: 'Focus on back and biceps. Rows, dead hangs, pull-ups.', stat: 'strength' },
        3: { title: 'Legs', desc: 'Focus on quads, hamstrings, and calves. Squats, lunges, wall sits.', stat: 'strength' },
        4: { title: 'Core & Stability', desc: 'Focus on abdominals and lower back. Plank variations, leg raises.', stat: 'endurance' },
        5: { title: 'Full Body Explosive', desc: 'Athletic circuit involving multiple muscle groups. Burpees, jumps.', stat: 'strength' },
        6: { title: 'Conditioning', desc: 'Cardiovascular training. Sprints, steady-state cardio, or HIIT.', stat: 'endurance' },
        0: { title: 'Active Recovery', desc: 'Stretching, mobility work, light walking. Preparing for the next cycle.', stat: 'discipline' }
      },
      side: [
        { title: 'The Extra Mile', desc: '1 extra set max reps pushups', stat: 'strength' },
        { title: 'Heat Resistance', desc: 'Endure a cold shower', stat: 'endurance' },
        { title: 'Clean Fuel', desc: 'No sugar for the entire day', stat: 'discipline' }
      ]
    },
    'fighter': {
      core: { title: 'Fighter Core Protocol', desc: `${30 + lvl*2} pushups, 3 rounds shadow boxing, 5 minutes jump rope.`, stat: 'endurance' },
      rot: {
        1: { title: 'Movement Focus', desc: 'Shadow boxing and footwork drills. Focus on stance and balance.', stat: 'aura' },
        2: { title: 'Explosive Power', desc: 'Explosive training and sprint work. High intensity bursts.', stat: 'strength' },
        3: { title: 'Technique Study', desc: 'Study fight footage or practice a specific combination block.', stat: 'intelligence' },
        4: { title: 'Mobility & Range', desc: 'Deep stretching and hip mobility. Kicking flexibility.', stat: 'endurance' },
        5: { title: 'Reaction Drills', desc: 'Speed bag, reflex ball, or partner reaction drills.', stat: 'aura' },
        6: { title: 'Combat Conditioning', desc: 'Heavy bag rounds, wrestling scrambles, or high volume calisthenics.', stat: 'strength' },
        0: { title: 'Recovery', desc: 'Light active recovery, rolling, injury prevention routines.', stat: 'discipline' }
      },
      side: [
        { title: 'Iron Neck', desc: 'Complete 3 sets of neck strengthening exercises', stat: 'strength' },
        { title: 'Oxygen Control', desc: 'Practice breath holding and box breathing protocols', stat: 'discipline' },
        { title: 'Grip & Forearm', desc: 'Perform heavy carries or towel hangs for grip strength', stat: 'strength' }
      ]
    },
    'scholar': {
      core: { title: 'Scholar Core Protocol', desc: `${30 + lvl*2} min focused study, 20 min revision, 10 flashcards/notes.`, stat: 'intelligence' },
      rot: {
        1: { title: 'Concept Acquisition', desc: 'Learn a completely new concept. Take structured notes.', stat: 'intelligence' },
        2: { title: 'Applied Practice', desc: 'Solve questions/problems. Apply knowledge to practical scenarios.', stat: 'intelligence' },
        3: { title: 'Deep Work Block', desc: '60 min uninterrupted focus session without breaking concentration.', stat: 'discipline' },
        4: { title: 'Revision Protocol', desc: 'Revise past notes, summarize them entirely in your own words.', stat: 'intelligence' },
        5: { title: 'Self-Testing', desc: 'Perform a self-quiz or practice exam questions to identify gaps.', stat: 'aura' },
        6: { title: 'Skill Expansion', desc: 'Broaden your horizons. Learn a tangential skill to compound knowledge.', stat: 'intelligence' },
        0: { title: 'Reflection & Planning', desc: 'Write what was learned, identify weak areas, plan next week.', stat: 'discipline' }
      },
      side: [
        { title: 'Broaden Horizon', desc: 'Read 10 pages of a book completely outside your primary field', stat: 'intelligence' },
        { title: 'Visual Synthesis', desc: 'Watch an educational video and take structural notes', stat: 'intelligence' },
        { title: 'Feynman Technique', desc: 'Teach a complex concept to someone else (or write a dummy summary)', stat: 'aura' }
      ]
    },
    'tech': {
      core: { title: 'Engineer Core Protocol', desc: `${45 + lvl*5} min coding block, solve 1 logic problem, read 1 technical article.`, stat: 'intelligence' },
      rot: {
        1: { title: 'Concept Study', desc: 'Learn a new programming concept, language feature, or pattern.', stat: 'intelligence' },
        2: { title: 'Algorithm Challenge', desc: 'Solve a moderate to difficult coding challenge (LeetCode/HackerRank).', stat: 'intelligence' },
        3: { title: 'Feature Development', desc: 'Build a specific feature or component for an ongoing project.', stat: 'wealth' },
        4: { title: 'Bug Hunt', desc: 'Debug a difficult issue or implement strong test coverage.', stat: 'discipline' },
        5: { title: 'Systems Architecture', desc: 'Study system design, backend architectures, or scaling principles.', stat: 'intelligence' },
        6: { title: 'Project Execution', desc: 'Dedicated block to build and advance a software project.', stat: 'wealth' },
        0: { title: 'Refactor & Review', desc: 'Clean up code, refactor messy components, review GitHub PRs.', stat: 'discipline' }
      },
      side: [
        { title: 'RTFM', desc: 'Read official documentation deeply for a framework you use', stat: 'discipline' },
        { title: 'Open Source', desc: 'Find an open source repo, read the code, and trace its execution', stat: 'intelligence' },
        { title: 'Performance Polish', desc: 'Optimize an existing script or codebase for speed and efficiency', stat: 'wealth' }
      ]
    },
    'jack': {
      core: { title: 'Balanced Core Protocol', desc: `10 min workout, 20 min study, 20 min work/build, 10 min discipline.`, stat: 'aura' },
      rot: {
        1: { title: 'Wealth Focus', desc: 'Start a conversation, outreach, or work on a business idea.', stat: 'wealth' },
        2: { title: 'Physical Focus', desc: 'Perform a full-body workout or intense cardio session.', stat: 'strength' },
        3: { title: 'Scholar Focus', desc: 'Study a new concept deeply and create flashcards.', stat: 'intelligence' },
        4: { title: 'Tech Focus', desc: 'Learn a coding fundamental, or build a small technical script.', stat: 'intelligence' },
        5: { title: 'Discipline Focus', desc: 'Abstain from all dopamine spikes (scrolling, sugar) for 6 hours.', stat: 'discipline' },
        6: { title: 'Mix Day', desc: 'Combine light variations of all paths. Keep the momentum.', stat: 'endurance' },
        0: { title: 'Reset', desc: 'Plan + reflection. Clean your environment and mind.', stat: 'aura' }
      },
      side: [
        { title: 'Curiosity', desc: 'Learn something new outside of your normal routine', stat: 'intelligence' },
        { title: 'Iterate', desc: 'Slightly improve one daily habit', stat: 'discipline' },
        { title: 'Micro-Challenge', desc: 'Complete one small task you have been putting off', stat: 'aura' }
      ]
    }
  };

  const pool = TEMPLATES[ctype] || TEMPLATES['jack'];
  
  missionsToAssign.push({
    id: mIdCore,
    class_type: ctype,
    title: pool.core.title,
    description: pool.core.desc,
    xp_reward: reqXP,
    stat_target: pool.core.stat,
    stat_amount: 1,
    is_required: 1
  });

  const rot = pool.rot[dayOfWeek] || pool.rot[0];
  missionsToAssign.push({
    id: mIdRot,
    class_type: ctype,
    title: rot.title,
    description: rot.desc,
    xp_reward: reqXP,
    stat_target: rot.stat,
    stat_amount: 1,
    is_required: 1
  });

  const side = pool.side[sideIdx];
  missionsToAssign.push({
    id: mIdSide,
    class_type: ctype,
    title: `Bonus: ${side.title}`,
    description: side.desc,
    xp_reward: baseXP,
    stat_target: side.stat,
    stat_amount: 1,
    is_required: 0
  });
}

app.get('/api/missions/today', auth, async (req: any, res) => {
  const userId = req.user.id;
  const today = getTodayString();
  
  await assignDailyMissions(userId);
  
  const missions = db.prepare(`
    SELECT um.id as user_mission_id, m.id as mission_id, m.title, m.description, m.xp_reward, m.is_required, m.stat_target, um.completed, um.xp_awarded, um.proof_text, um.proof_image
    FROM user_missions um
    JOIN missions m ON m.id = um.mission_id
    WHERE um.user_id = ? AND um.assigned_date = ?
    ORDER BY m.is_required DESC, m.title ASC
  `).all(userId, today);
  
  res.json(missions);
});

app.post('/api/missions/complete', auth, (req: any, res) => {
  const userId = req.user.id;
  const { user_mission_id, proof_text, proof_image } = req.body;
  const today = getTodayString();
  
  try {
    const um: any = db.prepare('SELECT * FROM user_missions WHERE id = ?').get(user_mission_id);
    if (!um) return res.status(404).json({ error: 'Mission not found' });
    if (um.user_id !== userId) return res.status(403).json({ error: 'Not your mission' });
    if (um.completed) return res.status(400).json({ error: 'Already completed' });
    if (um.assigned_date !== today) return res.status(400).json({ error: 'Mission expired' });
    
    if ((!proof_text || proof_text.toString().trim() === '') && !proof_image) {
      return res.status(400).json({ error: 'Proof is explicitly required to secure XP. No fake progress.' });
    }

    const mission: any = db.prepare('SELECT * FROM missions WHERE id = ?').get(um.mission_id);
    const user: any = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    
    let newStreak = user.current_streak;
    let yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().split('T')[0];
    
    if (user.last_completed_date === today) {
       newStreak = user.current_streak;
    } else if (user.last_completed_date === yesterday) {
       newStreak = user.current_streak + 1;
    } else {
       newStreak = 1;
    }
    
    const mult = computeMultiplier(newStreak);
    const finalXp = Math.floor(mission.xp_reward * mult);
    const newTotalXp = user.xp + finalXp;
    
    const oldLevel = user.level;
    const newLevel = computeLevel(newTotalXp);
    
    const oldRank = user.rank;
    const newRank = computeRank(newLevel);
    
    const bestStreak = Math.max(user.best_streak, newStreak);
    
    db.transaction(() => {
      // 1. Update user mission
      db.prepare('UPDATE user_missions SET completed = 1, completed_at = CURRENT_TIMESTAMP, xp_awarded = ?, proof_text = ?, proof_image = ? WHERE id = ?').run(finalXp, proof_text || '', proof_image || null, user_mission_id);
      
      // 2. Insert XP event
      db.prepare('INSERT INTO xp_events (id, user_id, amount, reason, user_mission_id) VALUES (?, ?, ?, ?, ?)')
        .run(randomUUID(), userId, finalXp, 'mission_complete', user_mission_id);
      
      // 3. Update User
      db.prepare(`
        UPDATE users 
        SET xp = ?, level = ?, rank = ?, current_streak = ?, best_streak = ?, streak_multiplier = ?, last_completed_date = ? 
        WHERE id = ?
      `).run(newTotalXp, newLevel, newRank, newStreak, bestStreak, mult, today, userId);
      
      // 4. Update Stat
      const safeStat = ['strength', 'intelligence', 'discipline', 'endurance', 'wealth', 'aura'].includes(mission.stat_target) ? mission.stat_target : 'strength';
      db.prepare(`UPDATE stats SET ${safeStat} = ${safeStat} + ? WHERE user_id = ?`).run(mission.stat_amount, userId);
    })();
    
    res.json({
      xp_awarded: finalXp,
      new_xp: newTotalXp,
      new_level: newLevel,
      leveled_up: newLevel > oldLevel,
      new_rank: newRank,
      ranked_up: newRank !== oldRank,
      new_streak: newStreak,
      new_multiplier: mult
    });
    
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ------ LEADERBOARD ------
app.get('/api/leaderboard', (req: any, res) => {
  const { sort = 'xp', limit = 50 } = req.query;
  let orderClause = 'users.xp DESC';
  if (sort === 'level') orderClause = 'users.level DESC, users.xp DESC';
  if (sort === 'streak') orderClause = 'users.current_streak DESC, users.xp DESC';
  if (sort === 'aura') orderClause = 'stats.aura DESC, users.xp DESC';
  
  const leaders = db.prepare(`
    SELECT users.id as user_id, users.username, users.class, users.xp, users.level, users.rank, users.current_streak, COALESCE(stats.aura, 0) as aura
    FROM users
    LEFT JOIN stats ON users.id = stats.user_id
    ORDER BY ${orderClause}
    LIMIT ?
  `).all(limit);
  
  res.json(leaders);
});

// ------ HISTORY ------
app.get('/api/history', auth, (req: any, res) => {
  const userId = req.user.id;
  const events = db.prepare(`
    SELECT x.id, x.amount, x.reason, x.created_at, m.title
    FROM xp_events x
    LEFT JOIN user_missions um ON x.user_mission_id = um.id
    LEFT JOIN missions m ON um.mission_id = m.id
    WHERE x.user_id = ?
    ORDER BY x.created_at DESC
    LIMIT 50
  `).all(userId);
  res.json(events);
});

// ------ ADMIN ------
app.get('/api/admin/stats', auth, (req: any, res) => {
  if (req.user.is_admin === 0) return res.status(403).json({ error: 'Forbidden' });
  
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get() as any;
  const today = getTodayString();
  const dau = db.prepare('SELECT COUNT(*) as c FROM users WHERE last_completed_date = ?').get(today) as any;
  
  const wau = db.prepare(`SELECT COUNT(*) as c FROM users WHERE last_completed_date >= date(?, '-7 days')`).get(today) as any;
  const totalXp = db.prepare(`SELECT SUM(xp) as s FROM users`).get() as any;
  const missionsCompleted = db.prepare(`SELECT COUNT(*) as c FROM user_missions WHERE completed = 1`).get() as any;
  const newUsers = db.prepare(`SELECT COUNT(*) as c FROM users WHERE date(created_at) >= date(?, '-7 days')`).get(today) as any;
  
  res.json({
    total_users: totalUsers.c,
    daily_active_users: dau.c,
    weekly_active_users: wau.c,
    total_xp: totalXp.s || 0,
    missions_completed: missionsCompleted.c,
    new_users_7d: newUsers.c
  });
});

function checkMissedStreaks() {
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toISOString().split('T')[0];

  try {
    db.prepare(`
      UPDATE users
      SET current_streak = 0, streak_multiplier = 1.00
      WHERE last_completed_date < ? AND current_streak > 0
    `).run(yesterday);
  } catch(e) {}
}

setInterval(checkMissedStreaks, 1000 * 60 * 60); // check every hour
checkMissedStreaks(); // check on startup

async function startServer() {
  const PORT = 3000;
  
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
