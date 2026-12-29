import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SignUpComponent from "@/components/auth/signup";
import { constructMetadata, getSafeRedirectPath } from "@/lib/utils";
import { getEnabledAuthProviders } from "@/lib/auth-providers";
import { Metadata } from "next/types";

export const metadata: Metadata = constructMetadata({
  title: "Sign Up",
  description: "Sign up for an account",
  canonical: "/signup",
});

interface SignUpProps {
  searchParams: {
    callback?: string | string[];
    next?: string | string[];
    [key: string]: string | string[] | undefined;
  };
}

export default async function SignUp({ searchParams }: SignUpProps) {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  const next = getSafeRedirectPath(
    Array.isArray(searchParams.next) ? searchParams.next[0] : searchParams.next,
    "/dashboard",
  );

  if (data?.user) {
    const callback = Array.isArray(searchParams.callback)
      ? searchParams.callback[0]
      : searchParams.callback;
    if (callback) {
      redirect(`/dashboard?callback=${encodeURIComponent(callback)}`);
    }
    redirect(next);
  }

  const providers = await getEnabledAuthProviders();

  return (
    <>
      <SignUpComponent next={next} providers={providers} />
    </>
  );
}
