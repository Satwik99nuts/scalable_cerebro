import { SignUp } from '@clerk/nextjs'

import { visualPreviewOnly } from "@/lib/preview-only";
import { redirect } from "next/navigation";

export default function Page() {
  if (visualPreviewOnly()) redirect("/app?demo=true");
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <SignUp />
    </div>
  )
}
