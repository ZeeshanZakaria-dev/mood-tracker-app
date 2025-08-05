import React from 'react';
import MoodLogger from './MoodLogger';
import MoodHistory from './MoodHistory';
import ProgressTracker from './ProgressTracker';

const Dashboard = () => {
  return (
    <div className="dashboard">
      <h2>Your Mood Dashboard</h2>
      <MoodLogger />
      <ProgressTracker />
      <MoodHistory />
    </div>
  );
};

export default Dashboard;