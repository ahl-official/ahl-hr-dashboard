import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { success: false, message: "Please select a PDF resume file." },
        { status: 400 }
      );
    }

    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      return NextResponse.json(
        { success: false, message: "Only PDF files are supported for auto-extraction." },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await getDocumentProxy(bytes);
    const extracted = await extractText(pdf, { mergePages: true });
    const text = String(extracted.text || "").trim().slice(0, 12000);

    if (!text) {
      return NextResponse.json(
        { success: false, message: "Could not read text from this PDF (it may be a scanned image)." },
        { status: 422 }
      );
    }

    // Convert to base64 so the browser can open it as a data: URL without a server round-trip
    const base64 = Buffer.from(bytes).toString("base64");
    const fileUrl = `data:application/pdf;base64,${base64}`;

    return NextResponse.json({
      success: true,
      data: {
        fileName: file.name,
        fileUrl,
        text,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to parse PDF resume." },
      { status: 500 }
    );
  }
}
