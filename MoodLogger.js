import React, { useState, useContext } from 'react';
import { db } from '../firebase/config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { AuthContext } from '../context/AuthContext';
import { moodTips } from '../tips';

const MoodLogger = () => {
  const [mood, setMood] = useState(3); // Default mood: 3 (Neutral)
  const [notes, setNotes] = useState('');
  const [tip, setTip] = useState('');
  const { currentUser } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      await addDoc(collection(db, 'moods'), {
        uid: currentUser.uid,
        mood: Number(mood),
        notes,
        createdAt: serverTimestamp(),
      });
      // Show a relevant tip
      const tipsForMood = moodTips[mood] || [];
      const randomTip = tipsForMood[Math.floor(Math.random() * tipsForMood.length)];
      setTip(randomTip);

      // Reset form
      setMood(3);
      setNotes('');
      alert('Mood logged successfully!');
    } catch (error) {
      console.error("Error adding document: ", error);
      alert('Failed to log mood.');
    }
  };

  const moodEmojis = { 1: '😞', 2: '😟', 3: '😐', 4: '🙂', 5: '😄' };

  return (
    <div className="card">
      <h3>How are you feeling today?</h3>
      <form onSubmit={handleSubmit}>
        <div className="mood-slider">
          <span>{moodEmojis[1]}</span>
          <input
            type="range"
            min="1"
            max="5"
            value={mood}
            onChange={(e) => setMood(e.target.value)}
          />
          <span>{moodEmojis[5]}</span>
          <span className="mood-value">{moodEmojis[mood]}</span>
        </div>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add some notes... (optional)"></textarea>
        <button type="submit">Log Mood</button>
      </form>
      {tip && <p className="tip">✨ **Suggestion:** {tip}</p>}
    </div>
  );
};

export default MoodLogger;