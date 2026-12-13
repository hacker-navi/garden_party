import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const VoterContext = createContext(null);

export function VoterProvider({ children }) {
  const [voter, setVoter] = useState(null);
  const [votedMap, setVotedMap] = useState({});
  const [settings, setSettings] = useState({
    showPublicResults: false,
    votingOpen: true,
    eventTitle: 'The Grand Gala Awards',
    eventSubtitle: '',
  });
  const [loading, setLoading] = useState(true);

  const refreshVoter = useCallback(async () => {
    try {
      const { data } = await api.get('/public/me');
      if (!data.authenticated) {
        localStorage.removeItem('gp_voter_token');
      }
      setVoter(data.voter || null);
      setVotedMap(data.votedMap || {});
      if (data.settings) setSettings(data.settings);
    } catch {
      localStorage.removeItem('gp_voter_token');
      setVoter(null);
      setVotedMap({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshVoter();
  }, [refreshVoter]);

  const enterPortal = async (name, voterCode = '') => {
    const payload = { name };
    if (voterCode && voterCode.trim()) {
      payload.voterCode = voterCode.trim();
    }
    const { data } = await api.post('/public/enter', payload);
    if (data.token) {
      localStorage.setItem('gp_voter_token', data.token);
    }
    setVoter(data.voter);
    setVotedMap(data.votedMap || {});
    if (data.settings) setSettings(data.settings);
    return data;
  };

  const logoutVoter = async () => {
    try {
      await api.post('/public/logout');
    } finally {
      localStorage.removeItem('gp_voter_token');
      setVoter(null);
      setVotedMap({});
    }
  };

  const markCategoryVoted = (categoryId, voteDetails) => {
    setVotedMap((prev) => ({
      ...prev,
      [String(categoryId)]: voteDetails,
    }));
  };

  return (
    <VoterContext.Provider
      value={{
        voter,
        votedMap,
        settings,
        loading,
        enterPortal,
        logoutVoter,
        refreshVoter,
        markCategoryVoted,
      }}
    >
      {children}
    </VoterContext.Provider>
  );
}

export function useVoter() {
  const ctx = useContext(VoterContext);
  if (!ctx) throw new Error('useVoter must be used inside VoterProvider');
  return ctx;
}
