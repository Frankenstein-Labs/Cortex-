import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SignUpComponent from "@/components/auth/signup";
import { constructMetadata } from "@/lib/utils";
import { Metadata } from "next/types";

export const metadata: Metadata = constructMetadata({
  title: "Sign Up",
  description: "Sign up for an account",
  canonical: "/signup",
});

interface SignUpProps {
  searchParams: {
    callback?: string | string[];
    [key: string]: string | string[] | undefined;
  };
}

export default async function SignUp({ searchParams }: SignUpProps) {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();

  if (data?.user) {
    const callback = Array.isArray(searchParams.callback)
      ? searchParams.callback[0]
      : searchParams.callback;
    if (callback) {
      redirect(`/dashboard?callback=${encodeURIComponent(callback)}`);
    }
    redirect("/dashboard");
  }
  return (
    <>
      <SignUpComponent />
    </>
  );
}
