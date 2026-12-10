import React from 'react';
import { Login } from './Login';

interface LandingPageProps {
  onLogin: () => void;
  onRegister: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLogin, onRegister }) => {
  return (
    <Login
      initialAuthMode="login"
      onAuthModeChange={mode => {
        if (mode === 'register') onRegister();
        else onLogin();
      }}
    />
  );
};
