import db from './db';
import { randomUUID } from 'crypto';

export function seedAchievements() {
  db.exec('DELETE FROM achievements');

  const achievements = [
    ['First Quest', 'Complete your very first mission.', '🎯', 'missions_completed', 1],
    ['First Level Up', 'Reach Level 2.', '⭐', 'level', 2],
    ['Level 10', 'Reach Level 10.', '🌟', 'level', 10],
    ['Level 25', 'Reach Level 25.', '👑', 'level', 25],
    ['Level 50', 'Reach Level 50.', '🔥', 'level', 50],
    ['7 Day Streak', 'Maintain a 7-day mission streak.', '⚡', 'streak', 7],
    ['30 Day Streak', 'Maintain a 30-day mission streak.', '⚡', 'streak', 30],
    ['100 XP', 'Accumulate 100 total XP.', '💎', 'xp', 100],
    ['1000 XP', 'Accumulate 1000 total XP.', '💎', 'xp', 1000],
    ['100 Missions', 'Complete 100 total missions.', '🏆', 'missions_completed', 100]
  ];

  const stmt = db.prepare('INSERT INTO achievements (id, title, description, badge_icon, requirement_type, requirement_value) VALUES (?, ?, ?, ?, ?, ?)');
  
  db.transaction(() => {
    for (const a of achievements) {
      stmt.run(randomUUID(), ...a);
    }
  })();
}

export function seedMissions() {
  // Clear existing missions to update with new clearer tasks
  db.exec('DELETE FROM user_missions');
  db.exec('DELETE FROM missions');

  const missions = [
    // WARRIOR
    ['warrior', '20 Pushups', 'Perform 20 strict pushups in total.', 50, 'strength', 2, 1],
    ['warrior', 'Workout Session', 'Complete a 30+ minute structured workout (weights, calisthenics, or cardio).', 60, 'strength', 3, 1],
    ['warrior', '10 Min Walk or Run', 'Complete a 10+ minute continuous outdoor walk or run.', 35, 'endurance', 2, 1],
    ['warrior', 'Hit Protein Target', 'Consume your daily protein goal.', 30, 'endurance', 1, 1],
    ['warrior', 'Stretch / Mobility', 'Perform a 10-minute dynamic stretching or mobility routine.', 25, 'endurance', 1, 1],
    ['warrior', 'Personal Record Attempt', 'Attempt a new 1-rep max or personal best in any major lift or run time.', 100, 'strength', 5, 0],
    ['warrior', 'Cold Shower', 'End your daily shower with 60 seconds of fully cold water.', 30, 'discipline', 1, 0],
    ['warrior', 'Sleep 7+ Hours', 'Log exactly or greater than 7 hours of sleep.', 40, 'endurance', 2, 0],
    ['warrior', 'Step Goal Hit', 'Hit your daily step count goal (>8,000 steps).', 35, 'endurance', 1, 0],

    // SCHOLAR
    ['scholar', '30 Min Study Session', 'Complete a 30-minute zero-distraction study or reading session.', 40, 'intelligence', 3, 1],
    ['scholar', 'Read 10 Pages', 'Read 10 pages of a non-fiction or educational book.', 20, 'intelligence', 1, 1],
    ['scholar', 'Practice Questions', 'Complete a targeted quiz or a set of practice problems for your field.', 35, 'intelligence', 2, 1],
    ['scholar', 'Review Notes', 'Review and organize your notes from a previous learning session.', 25, 'intelligence', 1, 1],
    ['scholar', 'Watch Educational Content', 'Watch 20+ minutes of a high-signal lecture or educational tutorial.', 25, 'intelligence', 1, 1],
    ['scholar', 'Complete a Course Module', 'Finish an entire module or chapter of a structured online course.', 80, 'intelligence', 4, 0],
    ['scholar', 'Teach Someone Something', 'Verbally explain a complex concept you recently learned to someone else.', 45, 'aura', 2, 0],
    ['scholar', 'No-Distraction Study Block', 'Engage in a 60-minute deep study session with your phone in another room.', 60, 'discipline', 2, 0],
    ['scholar', 'Flashcard Review', 'Run through your spaced-repetition flashcard deck until empty.', 20, 'intelligence', 1, 0],

    // BUILDER
    ['builder', 'Outreach Task', 'Send 5 personalized cold outreach emails or DMs.', 45, 'wealth', 2, 1],
    ['builder', 'Ship a Project Task', 'Complete one core feature or task that moves a current project closer to launch.', 60, 'wealth', 3, 1],
    ['builder', 'Content Creation', 'Write and publish one high-quality piece of content or social media post.', 40, 'wealth', 2, 1],
    ['builder', 'Skill Learning Block', 'Spend 30 minutes practicing a hard skill directly related to your business.', 35, 'intelligence', 2, 1],
    ['builder', 'Client / Customer Check-in', 'Contact one existing client or lead to follow up or offer value.', 30, 'aura', 1, 1],
    ['builder', 'Launch Something', 'Publicly ship a new feature, product, or major update to your audience.', 100, 'wealth', 5, 0],
    ['builder', 'Financial Review', 'Spend 15 minutes reviewing your business revenue, expenses, and cash flow.', 30, 'wealth', 1, 0],
    ['builder', 'Network / Connect', 'Have a 15+ minute voice or video call with a peer or mentor in your industry.', 40, 'aura', 2, 0],
    ['builder', 'Deep Work Block', 'Complete a 90-minute uninterrupted deep work sprint focused on your top priority.', 70, 'discipline', 3, 0],

    // MONK
    ['monk', 'No Scrolling Hour', 'Go the first or last hour of the day without looking at social media or short-form content.', 35, 'discipline', 2, 1],
    ['monk', 'Meditation', 'Complete a 10-minute guided or unguided meditation session.', 30, 'discipline', 1, 1],
    ['monk', 'Sleep Discipline', 'Be in bed with lights out by your pre-determined target bedtime.', 35, 'discipline', 2, 1],
    ['monk', 'Journaling', 'Write a physical journal entry reflecting on your day and goals.', 25, 'discipline', 1, 1],
    ['monk', 'Wake On Time', 'Wake up exactly at your target time without using the snooze button.', 30, 'discipline', 1, 1],
    ['monk', '7-Day Monk Mode Check-in', 'Successfully complete today while adhering to all strict Monk Mode rules.', 50, 'discipline', 2, 0],
    ['monk', 'Cold Exposure', 'Endure a 3-minute cold shower or cold plunge.', 30, 'endurance', 1, 0],
    ['monk', 'No Sugar Day', 'Consume absolutely no foods containing added sugars today.', 35, 'discipline', 1, 0],
    ['monk', 'Gratitude Practice', 'Write down exactly 3 specific things you are genuinely grateful for.', 20, 'aura', 1, 0],

    // JACK
    ['jack', 'Mixed Movement', 'Complete 15 minutes of any elevated heart-rate physical activity.', 35, 'strength', 1, 1],
    ['jack', 'Learn Something New', 'Spend 20 minutes learning a concept outside of your usual domain.', 30, 'intelligence', 1, 1],
    ['jack', 'One Discipline Habit', 'Complete one specific challenging habit you have been putting off.', 30, 'discipline', 1, 1],
    ['jack', 'Productive Task', 'Knock out one high-leverage task that accelerates your most important goal.', 35, 'wealth', 1, 1],
    ['jack', 'Connect With Someone', 'Have a meaningful, distraction-free conversation with a friend or family member.', 25, 'aura', 1, 1],
    ['jack', 'Full Body Day', 'Successfully complete a workout, study for 30m, and finish one professional task.', 90, 'strength', 2, 0],
    ['jack', 'Recovery Focus', 'Spend 20 minutes on active recovery (stretching, foam rolling) and sleep 8 hours.', 30, 'endurance', 1, 0],
    ['jack', 'Reflect & Plan', 'Spend 10 minutes reviewing today\'s outcomes and scheduling tomorrow\'s priorities.', 25, 'discipline', 1, 0],
    ['jack', 'Try Something Outside Comfort Zone', 'Take one specific action today that induces mild discomfort or fear of failure.', 50, 'aura', 2, 0]
  ];

  const stmt = db.prepare('INSERT INTO missions (id, class_type, title, description, xp_reward, stat_target, stat_amount, is_required) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  
  db.transaction(() => {
    for (const m of missions) {
      stmt.run(randomUUID(), ...m);
    }
  })();
}
