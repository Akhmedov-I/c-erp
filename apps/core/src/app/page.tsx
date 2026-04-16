import { redirect } from 'next/navigation';

// Root path → redirect to dashboard (auth guard will redirect to /login if needed)
export default function RootPage() {
  redirect('/dashboard');
}
