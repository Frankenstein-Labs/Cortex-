import ModulePage from "@/components/dashboard/module-page";

type PageProps = { params: { projectId: string } };

export default function Page({ params }: PageProps) {
  return (
    <ModulePage
      moduleKey="repo"
      context={`Current project: ${params.projectId}.`}
    />
  );
}
