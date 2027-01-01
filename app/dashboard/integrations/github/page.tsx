import IntegrationDetail from "@/components/dashboard/integration-detail";

export const dynamic = "force-dynamic";

export default function GithubIntegrationPage({
  searchParams,
}: {
  searchParams: {
    org?: string;
    error?: string;
    detail?: string;
    connected?: string;
    disconnected?: string;
  };
}) {
  return <IntegrationDetail provider="github" searchParams={searchParams} />;
}
