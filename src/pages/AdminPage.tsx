import { useState } from 'react';
import ProfileEditor from '../components/ProfileEditor';
import Chat from '../components/Chat';
import '../App.css';

type Tab = 'profile' | 'chat';

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('profile');

  return (
    <div className="app">
      <header className="header">
        <h1>Digital Twin</h1>
        <p className="tagline">Build an AI that speaks as you</p>
        <nav className="tabs">
          <button
            type="button"
            className={tab === 'profile' ? 'active' : ''}
            onClick={() => setTab('profile')}
          >
            Profile
          </button>
          <button
            type="button"
            className={tab === 'chat' ? 'active' : ''}
            onClick={() => setTab('chat')}
          >
            Chat
          </button>
        </nav>
      </header>

      <main className="main">
        {tab === 'profile' && <ProfileEditor />}
        {tab === 'chat' && <Chat />}
      </main>
    </div>
  );
}
