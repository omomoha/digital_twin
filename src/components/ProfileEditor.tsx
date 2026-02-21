import { useState, useEffect, useRef } from 'react';
import type { TwinProfile, ArticleAboutMe, VoiceTone, ResponseLength } from '../types/twin';
import { saveProfile, loadProfile } from '../lib/storage';
import { importFromLinkedIn, fetchArticle } from '../lib/api';
import { downloadProfile, parseImportedProfile } from '../lib/exportImport';
import {
  createTwin,
  updateTwin,
  getShareUrl,
  getStoredShare,
  setStoredShare,
  clearStoredShare,
} from '../lib/twinApi';

function StringList({
  items,
  onChange,
  placeholder,
  label,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  label: string;
}) {
  const [input, setInput] = useState('');

  const add = () => {
    const v = input.trim();
    if (v && !items.includes(v)) {
      onChange([...items, v]);
      setInput('');
    }
  };

  const remove = (i: number) => {
    onChange(items.filter((_, idx) => idx !== i));
  };

  return (
    <div className="string-list">
      <label>{label}</label>
      <div className="string-list-input">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder={placeholder}
        />
        <button type="button" onClick={add}>Add</button>
      </div>
      <ul className="string-list-tags">
        {items.map((item, i) => (
          <li key={i}>
            <span>{item}</span>
            <button type="button" onClick={() => remove(i)} aria-label="Remove">×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const DEFAULT_LINKEDIN_URL = 'https://www.linkedin.com/in/abraham-omomoh-2b2b8843/';

export default function ProfileEditor({ onSave }: { onSave?: () => void }) {
  const [profile, setProfile] = useState<TwinProfile>(() => loadProfile());
  const [linkedInUrl, setLinkedInUrl] = useState(profile.linkedinUrl || DEFAULT_LINKEDIN_URL);
  const [linkedInLoading, setLinkedInLoading] = useState(false);
  const [linkedInError, setLinkedInError] = useState<string | null>(null);
  const [articleUrl, setArticleUrl] = useState('');
  const [articleLoading, setArticleLoading] = useState(false);
  const [articleError, setArticleError] = useState<string | null>(null);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [publishLoading, setPublishLoading] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [storedShare, setStoredShareState] = useState<{ id: string; secret: string } | null>(() => getStoredShare());
  const shareUrl = storedShare ? getShareUrl(storedShare.id) : null;

  useEffect(() => {
    saveProfile(profile);
    onSave?.();
  }, [profile, onSave]);

  const handleImportLinkedIn = async () => {
    const url = linkedInUrl.trim();
    if (!url) return;
    setLinkedInLoading(true);
    setLinkedInError(null);
    try {
      const data = await importFromLinkedIn(url);
      setProfile((p) => ({
        ...p,
        linkedinUrl: url,
        name: data.name || p.name,
        about: data.about || data.headline || p.about,
        experience: data.experience?.length ? data.experience : p.experience,
        skills: data.skills?.length ? data.skills : p.skills,
      }));
    } catch (e) {
      setLinkedInError(e instanceof Error ? e.message : 'Import failed');
    } finally {
      setLinkedInLoading(false);
    }
  };

  const handleFetchArticle = async () => {
    const url = articleUrl.trim();
    if (!url) return;
    if (profile.articlesAboutMe.some((a) => a.url === url)) {
      setArticleError('This URL is already added.');
      return;
    }
    setArticleLoading(true);
    setArticleError(null);
    try {
      const data = await fetchArticle(url);
      const article: ArticleAboutMe = {
        url,
        title: data.title,
        excerpt: data.excerpt,
        fullText: data.fullText,
        fetchedAt: new Date().toISOString(),
      };
      setProfile((p) => ({
        ...p,
        articlesAboutMe: [...(p.articlesAboutMe || []), article],
      }));
      setArticleUrl('');
    } catch (e) {
      setArticleError(e instanceof Error ? e.message : 'Could not fetch article');
    } finally {
      setArticleLoading(false);
    }
  };

  const removeArticle = (index: number) => {
    setProfile((p) => ({
      ...p,
      articlesAboutMe: p.articlesAboutMe.filter((_, i) => i !== index),
    }));
  };

  function addKnowledgeEntry() {
    const id = `kb-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const now = new Date().toISOString();
    setProfile((p) => ({
      ...p,
      knowledgeBase: [...(p.knowledgeBase || []), { id, title: '', content: '', updatedAt: now }],
    }));
  }

  function updateKnowledgeEntry(id: string, patch: { title?: string; content?: string }) {
    const now = new Date().toISOString();
    setProfile((p) => ({
      ...p,
      knowledgeBase: (p.knowledgeBase || []).map((e) =>
        e.id === id ? { ...e, ...patch, updatedAt: now } : e
      ),
    }));
  }

  function removeKnowledgeEntry(id: string) {
    setProfile((p) => ({ ...p, knowledgeBase: (p.knowledgeBase || []).filter((e) => e.id !== id) }));
  }

  function handleExport() {
    downloadProfile(profile);
  }

  function handleImportFromPaste() {
    setImportError(null);
    setImportSuccess(false);
    const raw = importJson.trim();
    if (!raw) {
      setImportError('Paste JSON or use the file button.');
      return;
    }
    try {
      const next = parseImportedProfile(raw);
      setProfile(next);
      setImportJson('');
      setImportSuccess(true);
      setTimeout(() => setImportSuccess(false), 3000);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'Invalid profile JSON');
    }
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportSuccess(false);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const next = parseImportedProfile(text);
        setProfile(next);
        setImportSuccess(true);
        setTimeout(() => setImportSuccess(false), 3000);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Invalid profile file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handlePublish() {
    setPublishError(null);
    setPublishLoading(true);
    try {
      const { id, adminSecret } = await createTwin(profile);
      setStoredShare(id, adminSecret);
      setStoredShareState({ id, secret: adminSecret });
    } catch (e) {
      setPublishError(e instanceof Error ? e.message : 'Publish failed');
    } finally {
      setPublishLoading(false);
    }
  }

  async function handleUpdateTwin() {
    if (!storedShare) return;
    setUpdateError(null);
    setUpdateLoading(true);
    try {
      await updateTwin(storedShare.id, profile, storedShare.secret);
    } catch (e) {
      setUpdateError(e instanceof Error ? e.message : 'Update failed');
    } finally {
      setUpdateLoading(false);
    }
  }

  function handleCopyShareUrl() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl).catch(() => {});
  }

  function handleUnpublish() {
    clearStoredShare();
    setStoredShareState(null);
  }

  return (
    <section className="profile-editor panel">
      <h2>Your twin’s profile</h2>
      <p className="profile-hint">Define who you are so your digital twin can speak as you. Only you (the admin) can edit this page and the knowledge base. When you share the twin as a URL, others can only chat.</p>

      {/* Live share URL (deploy + share; only admin can update) */}
      <div className="profile-section live-share-section">
        <h3 className="profile-section-title">Share as URL</h3>
        <p className="field-hint">
          Publish your twin to get a link. Send the link to anyone—they can chat with your twin. Only you can change the profile and knowledge base (from this page).
        </p>
        {shareUrl ? (
          <>
            <div className="share-url-row">
              <input type="text" readOnly value={shareUrl} className="share-url-input" />
              <button type="button" className="btn-secondary" onClick={handleCopyShareUrl}>Copy link</button>
            </div>
            <div className="share-actions">
              <button type="button" className="btn-primary" onClick={handleUpdateTwin} disabled={updateLoading}>
                {updateLoading ? 'Updating…' : 'Update twin (save changes to shared link)'}
              </button>
              <button type="button" className="btn-remove" onClick={handleUnpublish}>Unpublish</button>
            </div>
            {updateError && <p className="field-error">{updateError}</p>}
          </>
        ) : (
          <>
            <button type="button" className="btn-primary" onClick={handlePublish} disabled={publishLoading}>
              {publishLoading ? 'Publishing…' : 'Publish to get share URL'}
            </button>
            {publishError && <p className="field-error">{publishError}</p>}
          </>
        )}
      </div>

      {/* LinkedIn import */}
      <div className="field linkedin-import">
        <label htmlFor="linkedin-url">Import from LinkedIn</label>
        <div className="linkedin-row">
          <input
            id="linkedin-url"
            type="url"
            value={linkedInUrl}
            onChange={(e) => setLinkedInUrl(e.target.value)}
            placeholder="https://www.linkedin.com/in/your-profile/"
          />
          <button
            type="button"
            onClick={handleImportLinkedIn}
            disabled={linkedInLoading}
          >
            {linkedInLoading ? 'Importing…' : 'Import profile'}
          </button>
        </div>
        {linkedInError && <p className="field-error">{linkedInError}</p>}
      </div>

      <div className="field">
        <label htmlFor="twin-name">Name</label>
        <input
          id="twin-name"
          type="text"
          value={profile.name}
          onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
          placeholder="Your name or how you want the twin to be called"
        />
      </div>

      <div className="field">
        <label htmlFor="twin-about">About you</label>
        <textarea
          id="twin-about"
          value={profile.about}
          onChange={(e) => setProfile((p) => ({ ...p, about: e.target.value }))}
          placeholder="Short bio: background, expertise, how you think and communicate..."
          rows={4}
        />
      </div>

      <StringList
        label="Experience (roles & highlights)"
        items={profile.experience}
        onChange={(experience) => setProfile((p) => ({ ...p, experience }))}
        placeholder="e.g. Lead at Andela, AI Academy..."
      />

      <StringList
        label="Skills"
        items={profile.skills}
        onChange={(skills) => setProfile((p) => ({ ...p, skills }))}
        placeholder="e.g. React, Scrum, program management"
      />

      <StringList
        label="Beliefs & values"
        items={profile.beliefs}
        onChange={(beliefs) => setProfile((p) => ({ ...p, beliefs }))}
        placeholder="e.g. Honesty over politeness"
      />

      <StringList
        label="Preferences"
        items={profile.preferences}
        onChange={(preferences) => setProfile((p) => ({ ...p, preferences }))}
        placeholder="e.g. Prefer short answers"
      />

      <StringList
        label="Voice samples"
        items={profile.voiceSamples}
        onChange={(voiceSamples) => setProfile((p) => ({ ...p, voiceSamples }))}
        placeholder="A sentence you'd actually say (style, tone)"
      />

      {/* Voice & chat settings */}
      <div className="profile-section">
        <h3 className="profile-section-title">Voice & chat</h3>
        <div className="field-row">
          <div className="field">
            <label htmlFor="voice-tone">Tone</label>
            <select
              id="voice-tone"
              value={profile.voiceTone}
              onChange={(e) => setProfile((p) => ({ ...p, voiceTone: e.target.value as VoiceTone }))}
            >
              <option value="casual">Casual</option>
              <option value="neutral">Neutral</option>
              <option value="formal">Formal</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="response-length">Response length</label>
            <select
              id="response-length"
              value={profile.responseLength}
              onChange={(e) => setProfile((p) => ({ ...p, responseLength: e.target.value as ResponseLength }))}
            >
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="long">Long</option>
            </select>
          </div>
        </div>
        <StringList
          label="Catchphrases"
          items={profile.catchphrases}
          onChange={(catchphrases) => setProfile((p) => ({ ...p, catchphrases }))}
          placeholder="Phrases you often use"
        />
        <div className="field-row">
          <div className="field">
            <label htmlFor="model">Model</label>
            <select
              id="model"
              value={profile.model}
              onChange={(e) => setProfile((p) => ({ ...p, model: e.target.value }))}
            >
              <option value="gpt-4o-mini">GPT-4o mini (faster, cheaper)</option>
              <option value="gpt-4o">GPT-4o (stronger)</option>
              <option value="gpt-4o-nano">GPT-4o nano (fastest)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="max-tokens">Max reply length</label>
            <select
              id="max-tokens"
              value={profile.maxTokens}
              onChange={(e) => setProfile((p) => ({ ...p, maxTokens: Number(e.target.value) }))}
            >
              <option value={256}>256 tokens</option>
              <option value={512}>512</option>
              <option value={1024}>1024</option>
              <option value={2048}>2048</option>
            </select>
          </div>
        </div>
      </div>

      {/* Articles about you */}
      <div className="field articles-about">
        <label>Articles or pages about you</label>
        <p className="field-hint">Add URLs of news articles, interviews, or blog posts. We’ll fetch the content so your twin can use it.</p>
        <div className="linkedin-row">
          <input
            type="url"
            value={articleUrl}
            onChange={(e) => setArticleUrl(e.target.value)}
            placeholder="https://..."
          />
          <button
            type="button"
            onClick={handleFetchArticle}
            disabled={articleLoading}
          >
            {articleLoading ? 'Fetching…' : 'Fetch & add'}
          </button>
        </div>
        {articleError && <p className="field-error">{articleError}</p>}
        {profile.articlesAboutMe?.length > 0 && (
          <ul className="articles-list">
            {profile.articlesAboutMe.map((a, i) => (
              <li key={a.url + a.fetchedAt}>
                <a href={a.url} target="_blank" rel="noopener noreferrer">{a.title || a.url}</a>
                {a.excerpt && <span className="article-excerpt">{a.excerpt.slice(0, 120)}…</span>}
                <button type="button" onClick={() => removeArticle(i)} aria-label="Remove">×</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Knowledge base */}
      <div className="profile-section">
        <h3 className="profile-section-title">Knowledge base</h3>
        <p className="field-hint">Add facts, FAQs, or updates over time. Your twin will use these when answering.</p>
        <button type="button" className="btn-secondary" onClick={addKnowledgeEntry}>
          + Add entry
        </button>
        {(profile.knowledgeBase || []).length > 0 && (
          <ul className="knowledge-list">
            {(profile.knowledgeBase || []).map((entry) => (
              <li key={entry.id} className="knowledge-entry">
                <input
                  className="knowledge-title"
                  value={entry.title}
                  onChange={(e) => updateKnowledgeEntry(entry.id, { title: e.target.value })}
                  placeholder="Title (optional)"
                />
                <textarea
                  className="knowledge-content"
                  value={entry.content}
                  onChange={(e) => updateKnowledgeEntry(entry.id, { content: e.target.value })}
                  placeholder="What should your twin know?"
                  rows={3}
                />
                <div className="knowledge-entry-footer">
                  <button type="button" className="btn-remove" onClick={() => removeKnowledgeEntry(entry.id)} aria-label="Remove entry">
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Share your twin (export / import for mentor use) */}
      <div className="profile-section">
        <h3 className="profile-section-title">Share your twin</h3>
        <p className="field-hint">
          To use your twin as a mentor: <strong>Export</strong> your profile and send the file to the person. They open Digital Twin, go to Profile → Import below, load the file, then go to Chat to talk with your twin.
        </p>
        <div className="share-actions">
          <button type="button" className="btn-primary" onClick={handleExport}>
            Export profile (download file)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            style={{ display: 'none' }}
            aria-hidden
          />
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            Import from file
          </button>
        </div>
        <div className="import-paste">
          <label>Or paste exported JSON</label>
          <textarea
            value={importJson}
            onChange={(e) => { setImportJson(e.target.value); setImportError(null); }}
            placeholder='{"name":"...", ...}'
            rows={3}
          />
          <button type="button" className="btn-secondary" onClick={handleImportFromPaste}>
            Import from paste
          </button>
        </div>
        {importError && <p className="field-error">{importError}</p>}
        {importSuccess && <p className="field-success">Profile imported. You can chat with this twin now.</p>}
      </div>
    </section>
  );
}
