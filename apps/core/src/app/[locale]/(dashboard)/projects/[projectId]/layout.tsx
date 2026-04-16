'use client';
import { ProjectProvider } from '@/contexts/ProjectContext';

export default function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { projectId: string };
}) {
  return (
    <ProjectProvider projectId={params.projectId}>
      {children}
    </ProjectProvider>
  );
}
