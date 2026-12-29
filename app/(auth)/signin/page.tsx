import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SignInComponent from "@/components/auth/signin";
import { constructMetadata } from "@/lib/utils";
import { Metadata } from "next/types";

export const metadata: Metadata = constructMetadata({
  title: "Sign In",
  description: "Sign in to your account",
  canonical: "/signin",
});

interface SignInProps {
  searchParams: {
    callback?: string | string[];
    [key: string]: string | string[] | undefined;
  };
}

export default async function SignIn({ searchParams }: SignInProps) {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();

  if (data?.user) {
    const callback = Array.isArray(searchParams.callback)
      ? searchParams.callback[0]
      : searchParams.callback;
    if (callback) {
      redirect(`/dashboard?callback=${encodeURIComponent(callback)}`);
    } else {
      redirect("/dashboard");
    }
  }
  return (
    <>
      <SignInComponent />
    </>
  );
}
