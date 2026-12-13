import { auth } from "@clerk/nextjs/server";
import React from "react";
import { getOwnedNote, parseNoteId } from "@/lib/notes";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { clerk } from "@/lib/clerk-server";
import TipTapEditor from "@/components/TipTapEditor";
import DeleteButton from "@/components/DeleteButton";

type Props = {
  params: Promise<{
    noteId: string;
  }>;
};

const NotebookPage = async (props: Props) => {
  const { userId } = await auth();
  if (!userId) {
    return redirect("/dashboard");
  }

  const params = await props.params;
  const noteId = parseNoteId(params.noteId);
  if (noteId === null) {
    return redirect("/dashboard");
  }
  const user = clerk.users.getUser(userId);

  const note = await getOwnedNote(noteId, userId);
  if (!note) {
    return redirect("/dashboard");
  }
  return (
    <div className="min-h-screen grainy p-8">
      <div className="max-w-4xl mx-auto">
        <div className="border shadow-xl border-stone-200 rounded-lg p-4 flex items-center">
          <Link href="/dashboard">
            <Button className="bg-green-600" size={"sm"}>
              Back
            </Button>
          </Link>
          <div className="w-3"></div>
          <span className="font-semibold">
            {(await user).firstName} {(await user).lastName}
          </span>
          <span className="inline-block mx-1">/</span>
          <span className="text-stone-500 font-semibold">{note.name}</span>
          <div className="ml-auto">
            <DeleteButton noteId={note.id} />
          </div>
        </div>

        <div className="h-4"></div>
        <div className="border-stone-200 shadow-xl border rounded-lg px-16 py-8 w-full">
          <TipTapEditor note={note} />
        </div>
      </div>
    </div>
  );
};

export default NotebookPage;
