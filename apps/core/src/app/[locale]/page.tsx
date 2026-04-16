import {redirect} from 'next/navigation';

// Root path within locale → redirect to projects dashboard
export default function RootPage() {
  redirect('/projects');
}
