import { useState, useEffect, useCallback } from "react";
import { AuthContext } from "./useAuth";
import { fetchCurrentUser, logoutSession } from "../services/api";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [citizenAppIds, setCitizenAppIds] = useState([]);
  const [mlResultsByRecId, setMlResultsByRecId] = useState({});
  const [shapResultsByRecId, setShapResultsByRecId] = useState({});
  const [applicationMetaByRecId, setApplicationMetaByRecId] = useState({});
  const [officerNotesByRecId, setOfficerNotesByRecId] = useState({});

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((data) => {
        if (active && data?.user) {
          setSession({
            ...data.user,
            authMode: "verified"
          });
        }
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const startSession = useCallback((userSession) => {
    setSession({
      ...userSession,
      authMode: userSession.authMode || "verified"
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } catch {
      // Clear client state regardless
    }
    setSession(null);
    setCitizenAppIds([]);
  }, []);

  const registerOwnedApplication = useCallback((recommendationId) => {
    if (!recommendationId) return;
    setCitizenAppIds((prev) =>
      prev.includes(recommendationId) ? prev : [recommendationId, ...prev]
    );
  }, []);

  const saveMlSnapshot = useCallback((recommendationId, mlResult, mlInput) => {
    if (!recommendationId) return;
    setMlResultsByRecId((prev) => ({
      ...prev,
      [recommendationId]: { result: mlResult, input: mlInput }
    }));
  }, []);

  const saveShapSnapshot = useCallback((recommendationId, shapExplanation) => {
    if (!recommendationId) return;
    setShapResultsByRecId((prev) => ({
      ...prev,
      [recommendationId]: shapExplanation
    }));
  }, []);

  const saveApplicationMeta = useCallback((recommendationId, meta) => {
    if (!recommendationId) return;
    setApplicationMetaByRecId((prev) => ({
      ...prev,
      [recommendationId]: meta
    }));
  }, []);

  const saveOfficerNote = useCallback((recommendationId, noteData) => {
    if (!recommendationId) return;
    setOfficerNotesByRecId((prev) => ({
      ...prev,
      [recommendationId]: {
        ...noteData,
        updatedAt: new Date().toISOString()
      }
    }));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        authLoading,
        startSession,
        logout,
        citizenAppIds,
        registerOwnedApplication,
        mlResultsByRecId,
        saveMlSnapshot,
        shapResultsByRecId,
        saveShapSnapshot,
        applicationMetaByRecId,
        saveApplicationMeta,
        officerNotesByRecId,
        saveOfficerNote
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
