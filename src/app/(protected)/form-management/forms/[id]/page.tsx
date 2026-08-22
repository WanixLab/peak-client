import FormDetailPage from '@/components/form-management/FormDetailPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FormDetailPage formId={id} />;
}
