import { createContext, useContext } from 'react';

// { email, role, client } when signed in to the team database; null in local mode.
export const TeamContext = createContext(null);
export const useTeam = () => useContext(TeamContext);
