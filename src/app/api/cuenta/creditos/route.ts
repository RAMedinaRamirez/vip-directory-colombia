import { revalidatePath } from "next/cache";
import { canjearCreditos } from "@/lib/servidor/creditos";
import { json, responder } from "@/lib/servidor/respuesta";

export async function POST(req: Request) {
  return responder(async () => {
    const res = await canjearCreditos(await json(req));
    revalidatePath("/", "layout");
    return res;
  });
}
