'use client';

import LoginForm from '../LoginForm';

export default function AdminLogin() {
  return <LoginForm email title="Admin login" intro="Manage projects, articles, messages and settings." onDone={() => location.assign('/admin')} />;
}
