import { datasets, datasetStream } from "@/server/datasets";
import { cors, endpoint, preflight, problem, publicCache } from "@/server/http";

export const OPTIONS = preflight;
export const GET = (req: Request, ctx: RouteContext<"/datasets/[file]">) => endpoint(req, async () => {
  const { file } = await ctx.params;
  if (!Object.hasOwn(datasets, file)) return problem(404, "not_found", `Available files: ${Object.keys(datasets).join(", ")}.`);
  return new Response(datasetStream(datasets[file]), { headers: { ...cors, "content-type": datasets[file].type, "cache-control": publicCache,
    "content-disposition": `attachment; filename="ai-readroom-${file}"` } });
}, 10, "dataset");
