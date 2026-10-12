import { AcademicDataProvider } from '@/components/academic-data/AcademicDataProvider';
export default function Layout({ children }: { children: React.ReactNode }) {
  return <AcademicDataProvider>{children}</AcademicDataProvider>;
}
