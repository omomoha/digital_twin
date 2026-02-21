import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getTwin } from '../lib/twinApi';
import type { TwinProfile } from '../types/twin';
import Chat from '../components/Chat';

export default function ShareChatPage() {
  const { twinId } = useParams<{ twinId: string }>();
  const [profile, setProfile] = useState<TwinProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!twinId) {
      setLoading(false);
      setError('Missing twin ID');
      return;
    }
    getTwin(twinId)
      .then(({ profile: p }) => {
        setProfile(p);
        setError(null);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : 'Failed to load twin');
        setProfile(null);
      })
      .finally(() => setLoading(false));
  }, [twinId]);

  if (loading) {
    return (
      <div className="app share-view">
        <header className="header share-header">
          <h1>Digital Twin</h1>
          <p className="tagline">Loading…</p>
        </header>
        <main className="main" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="app share-view">
        <header className="header share-header">
          <h1>Digital Twin</h1>
          <p className="tagline">This twin is not available.</p>
          <p className="field-error">{error ?? 'Not found'}</p>
          <Link to="/" className="link-back">Go to Digital Twin</Link>
        </header>
        <main className="main" />
      </div>
    );
  }

  const title = profile.name ? `Chat with ${profile.name}'s twin` : "Chat with twin";

  return (
    <div className="app share-view">
      <header className="header share-header">
        <h1>Digital Twin</h1>
        <p className="tagline">{title}</p>
        <Link to="/" className="link-back">Create your own twin</Link>
      </header>
      <main className="main">
        <Chat
          profileOverride={profile}
          shareTwinId={twinId}
          shareTitle={title}
        />
      </main>
    </div>
  );
}
