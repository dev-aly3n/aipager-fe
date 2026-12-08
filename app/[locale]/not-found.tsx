import type { Metadata } from "next";
import { NotFoundBody } from "@/components/not-found-body";

/**
 * A page inside a real language that calls notFound() (a docs or blog slug
 * that does not exist) lands here, inside that language's document. The
 * text is English, so it says so, whatever the document's language is.
 */
export const metadata: Metadata = {
  title: "Page not found · aipager",
  description: "There is no page at this address on aipager.run.",
};

export default function NotFound() {
  return (
    <div lang="en" dir="ltr">
      <NotFoundBody />
    </div>
  );
}
