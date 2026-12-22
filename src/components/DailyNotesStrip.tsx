import React, { useMemo, useState } from 'react';
import { Clock, EyeOff, Plus, Send, Trash2, X } from 'lucide-react';
import {
  formatNoteRemaining,
  getReciprocalPresenceBadge,
  isNoteActive,
  NOTE_MAX_LENGTH,
  PRESENCE_OPTIONS,
  QUICK_NOTE_IDEAS,
} from '../lib/presence';
import { MatchRecord, PresenceMode, Profile, UserSession } from '../types';

interface DailyNotesStripProps {
  session: UserSession;
  matches: MatchRecord[];
  profiles: Profile[];
  blockedIds: string[];
  compact?: boolean;
  onUpdateDailyNote: (note: string | null) => void;
  onUpdatePresenceMode: (mode: PresenceMode) => void;
  onSelectMatch: (profileId: string) => void;
}

export const DailyNotesStrip: React.FC<DailyNotesStripProps> = ({
  session,
  matches,
  profiles,
  blockedIds,
  compact = false,
  onUpdateDailyNote,
  onUpdatePresenceMode,
  onSelectMatch,
}) => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const myMode: PresenceMode = session.presenceMode ?? 'active_today';
  const myNoteActive = isNoteActive(session.dailyNote, session.dailyNoteAt);
  const myAvatar = (Array.isArray(session.photos) && session.photos[0]) || session.imageUrl;

  const matchNotes = useMemo(() => {
    return matches
      .filter((m) => !blockedIds.includes(m.profileId))
      .map((m) => {
        const prof = profiles.find((p) => p.id === m.profileId);
        if (!prof) return null;
        const noteActive = isNoteActive(prof.dailyNote, prof.dailyNoteAt);
        const presence = getReciprocalPresenceBadge(myMode, prof);
        if (!noteActive && !presence) return null;
        return { match: m, profile: prof, noteActive, presence };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .slice(0, 10);
  }, [matches, blockedIds, profiles, myMode]);

  const openComposer = () => {
    setDraft(myNoteActive && session.dailyNote ? session.dailyNote : '');
    setComposerOpen((prev) => !prev);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim().slice(0, NOTE_MAX_LENGTH);
    onUpdateDailyNote(clean || null);
    setComposerOpen(false);
  };

  const avatarSize = compact ? 'w-12 h-12' : 'w-[54px] h-[54px]';

  return (
    <div className="space-y-2.5">
      <div className="flex items-end gap-3 overflow-x-auto pt-4 pb-1 px-0.5">
        {/* Own 24h Note & Presence Bubble */}
        <button
          type="button"
          onClick={openComposer}
          className="relative flex flex-col items-center gap-1 shrink-0 cursor-pointer group min-w-[66px]"
        >
          {/* Floating mini speech bubble above avatar */}
          <div
            className={`absolute -top-4 left-1/2 -translate-x-1/2 z-10 px-2 py-0.5 rounded-xl text-[10px] leading-tight font-medium max-w-[82px] truncate shadow-md border ${
              myNoteActive
                ? 'bg-[#1F2433] border-white/15 text-white'
                : 'bg-[#161923] border-white/10 text-zinc-300'
            }`}
          >
            {myNoteActive ? session.dailyNote : 'Nota 24h'}
          </div>

          <div className="relative">
            {myAvatar && !failedImages['me'] ? (
              <img
                src={myAvatar}
                alt={session.name}
                referrerPolicy="no-referrer"
                onError={() => setFailedImages((p) => ({ ...p, me: true }))}
                className={`${avatarSize} rounded-full object-cover border-2 ${
                  myMode === 'open_now'
                    ? 'border-emerald-400'
                    : myMode === 'active_today'
                      ? 'border-[#38BDF8]'
                      : 'border-white/20'
                } transition-transform group-active:scale-95`}
              />
            ) : (
              <div
                className={`${avatarSize} rounded-full bg-[#1C202B] border-2 ${
                  myMode === 'open_now'
                    ? 'border-emerald-400'
                    : myMode === 'active_today'
                      ? 'border-[#38BDF8]'
                      : 'border-white/20'
                } flex items-center justify-center text-xs font-bold text-zinc-200`}
              >
                {session.name.slice(0, 2).toUpperCase()}
              </div>
            )}

            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#12141A] border border-white/20 text-white flex items-center justify-center">
              {myMode === 'hidden' ? (
                <EyeOff className="w-2.5 h-2.5 text-zinc-400" />
              ) : (
                <Plus className="w-3 h-3" />
              )}
            </span>
          </div>

          <span className="text-[10px] font-medium text-zinc-300 whitespace-nowrap max-w-[68px] truncate">
            {myNoteActive ? 'Sua nota' : 'Sua nota'}
          </span>
        </button>

        {/* Matches with Active 24h Notes or Reciprocal Presence */}
        {matchNotes.map(({ match, profile, noteActive, presence }) => {
          const isHidden = profile.discreetMode && !match.photoUnlocked;
          const avatarUrl =
            (Array.isArray(profile.photos) && profile.photos[0]) || profile.imageUrl;
          return (
            <button
              key={`note_${profile.id}`}
              type="button"
              onClick={() => onSelectMatch(profile.id)}
              className="relative flex flex-col items-center gap-1 shrink-0 cursor-pointer group min-w-[66px]"
              title={
                noteActive && profile.dailyNote
                  ? `${profile.name}: "${profile.dailyNote}"`
                  : `${profile.name} · ${presence?.label ?? ''}`
              }
            >
              {noteActive && profile.dailyNote && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10 px-2 py-0.5 rounded-xl bg-[#1A1F2E] border border-[#FF5864]/35 text-[10px] leading-tight text-zinc-100 max-w-[84px] truncate shadow-md">
                  {profile.dailyNote}
                </div>
              )}

              <div className="relative">
                {avatarUrl && !failedImages[profile.id] && !isHidden ? (
                  <img
                    src={avatarUrl}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((p) => ({ ...p, [profile.id]: true }))}
                    className={`${avatarSize} rounded-full object-cover border border-white/15 transition-transform group-active:scale-95`}
                  />
                ) : (
                  <div
                    className={`${avatarSize} rounded-full bg-[#1B1F2A] border border-white/15 flex items-center justify-center text-xs font-bold text-zinc-300`}
                  >
                    {isHidden ? (
                      <EyeOff className="w-4 h-4 text-[#FF5864]" />
                    ) : (
                      profile.name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                )}

                {presence && (
                  <span
                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-[#0D0F15] ${
                      presence.tone === 'emerald' ? 'bg-emerald-400' : 'bg-[#38BDF8]'
                    }`}
                  />
                )}
              </div>

              <span className="text-[10px] font-medium text-zinc-400 whitespace-nowrap max-w-[66px] truncate">
                {profile.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline 24h Note & Reciprocal Status Composer */}
      {composerOpen && (
        <div className="p-3 rounded-xl bg-[#151822] border border-white/12 space-y-2.5 text-xs animate-tria-sheet-up">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#FF655B]" />
              <span>Sua nota curta (some em 24h)</span>
            </span>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Fechar editor de nota"
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <form onSubmit={handleSaveNote} className="space-y-2">
            <div className="relative">
              <input
                type="text"
                maxLength={NOTE_MAX_LENGTH}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ex.: Livre hoje à noite em SP..."
                className="w-full h-9 pl-3 pr-12 rounded-lg bg-[#0B0D13] border border-white/10 focus:border-[#FF5864] text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono-num text-[10px] text-zinc-500">
                {draft.length}/{NOTE_MAX_LENGTH}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_NOTE_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setDraft(idea)}
                  className="px-2 py-1 rounded-md bg-[#0D1018] hover:bg-[#1E2332] border border-white/[0.08] text-[10px] text-zinc-300 cursor-pointer"
                >
                  {idea}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              {myNoteActive ? (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateDailyNote(null);
                    setComposerOpen(false);
                  }}
                  className="min-h-[32px] px-2.5 rounded-lg bg-[#1C1720] hover:bg-[#2E1A22] text-zinc-300 hover:text-[#FF8A84] text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Apagar · {formatNoteRemaining(session.dailyNoteAt)}</span>
                </button>
              ) : (
                <span className="text-[10px] text-zinc-500">Visível para seus matches</span>
              )}

              <button
                type="submit"
                className="min-h-[32px] px-3 rounded-lg tria-gradient text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3 h-3" />
                <span>Publicar</span>
              </button>
            </div>
          </form>

          <div className="pt-2 border-t border-white/[0.07] space-y-1.5">
            <p className="text-[10px] text-zinc-400">
              Seu status (recíproco — oculto esconde o seu e o dos outros):
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {PRESENCE_OPTIONS.map((opt) => {
                const active = myMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdatePresenceMode(opt.value)}
                    className={`min-h-[30px] px-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? opt.value === 'open_now'
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                          : opt.value === 'active_today'
                            ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8]'
                            : 'bg-white/10 border-white/30 text-white'
                        : 'bg-[#0D1018] border-white/[0.08] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
