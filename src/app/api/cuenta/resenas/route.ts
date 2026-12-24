import { revalidatePath } from "next/cache";
import { guardarPreferenciaResenas } from "@/lib/servidor/resenas";
import { json, responder } from "@/lib/servidor/respuesta";

export async function POST(req: Request) {
  return responder(async () => {
    const res = await guardarPreferenciaResenas((await json(req)).acepta);
    revalidatePath("/", "layout");
    return res;
  });
}
