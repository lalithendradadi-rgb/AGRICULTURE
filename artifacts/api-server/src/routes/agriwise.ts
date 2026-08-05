import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { and, desc, eq } from "drizzle-orm";
import { db, advisoriesTable, farmsTable } from "@workspace/db";
import {
  CreateFarmBody,
  CreateFarmResponse,
  DeleteFarmParams,
  DiagnoseCropBody,
  DiagnoseCropResponse,
  GenerateAdvisoryBody,
  GenerateAdvisoryResponse,
  GetDashboardResponse,
  ListAdvisoriesResponse,
  ListFarmsResponse,
  SendAssistantMessageBody,
  SendAssistantMessageResponse,
} from "@workspace/api-zod";
import { generateAssistantReply, generateJson, generateJsonFromParts } from "../lib/agriwise-ai";

const router: IRouter = Router();

function currentUserId(req: Parameters<typeof getAuth>[0]): string {
  const userId = getAuth(req).userId;
  if (!userId) {
    throw new Error("Authenticated Clerk user is required");
  }
  return userId;
}

type AdvisoryPayload = {
  healthScore: number;
  primaryDiagnosis: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  fertilizerSchedule: Array<{
    daysFromNow: number;
    fertilizerName: string;
    dosagePerAcre: string;
    applicationMethod: string;
  }>;
  irrigationPlan: {
    waterVolumeLitersPerAcre: number;
    frequencyDays: number;
    notes: string;
  };
  actionSummary: string[];
};

function farmResponse(farm: typeof farmsTable.$inferSelect) {
  return {
    ...farm,
    createdAt: farm.createdAt.toISOString(),
  };
}

function advisoryResponse(advisory: typeof advisoriesTable.$inferSelect) {
  const payload = advisory.advisoryResponse as AdvisoryPayload;
  return {
    id: advisory.id,
    farmId: advisory.farmId,
    cropName: advisory.cropName,
    createdAt: advisory.createdAt.toISOString(),
    ...payload,
  };
}

router.get("/dashboard", async (req, res): Promise<void> => {
  const ownerId = currentUserId(req);
  const farms = await db.select().from(farmsTable).where(eq(farmsTable.ownerId, ownerId)).orderBy(desc(farmsTable.createdAt));
  const recent = await db
    .select()
    .from(advisoriesTable)
    .innerJoin(farmsTable, eq(advisoriesTable.farmId, farmsTable.id))
    .where(eq(farmsTable.ownerId, ownerId))
    .orderBy(desc(advisoriesTable.createdAt))
    .limit(1);
  const totalAcres = farms.reduce((sum, farm) => sum + farm.sizeAcres, 0);
  const averageHealth = farms.length
    ? Math.round(farms.reduce((sum, farm) => sum + farm.healthScore, 0) / farms.length)
    : 0;
  const data = {
    farmsCount: farms.length,
    totalAcres,
    averageHealth,
    activeAlerts: farms.filter((farm) => farm.healthScore < 70).length,
    nextAction: recent[0]
      ? {
          title: "Review your latest advisory",
          detail: `Your ${recent[0].advisories.cropName} plan is ready for a field check.`,
          dueInDays: 1,
        }
      : {
          title: farms.length ? "Generate your first advisory" : "Add your first farm",
          detail: farms.length
            ? "Use your crop and soil readings to get a plan for this week."
            : "Create a farm profile to start receiving crop-specific guidance.",
          dueInDays: 0,
        },
    healthTrend: [
      { label: "May 12", score: Math.max(0, averageHealth - 8) },
      { label: "May 19", score: Math.max(0, averageHealth - 4) },
      { label: "May 26", score: Math.max(0, averageHealth - 2) },
      { label: "Jun 02", score: averageHealth },
    ],
  };
  res.json(GetDashboardResponse.parse(data));
});

router.get("/farms", async (req, res): Promise<void> => {
  const farms = await db.select().from(farmsTable).where(eq(farmsTable.ownerId, currentUserId(req))).orderBy(desc(farmsTable.createdAt));
  res.json(ListFarmsResponse.parse(farms.map(farmResponse)));
});

router.post("/farms", async (req, res): Promise<void> => {
  const parsed = CreateFarmBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [farm] = await db
    .insert(farmsTable)
    .values({ ...parsed.data, ownerId: currentUserId(req) })
    .returning();
  res.status(201).json(CreateFarmResponse.parse(farmResponse(farm)));
});

router.delete("/farms/:id", async (req, res): Promise<void> => {
  const parsed = DeleteFarmParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const deleted = await db
    .delete(farmsTable)
    .where(and(eq(farmsTable.id, parsed.data.id), eq(farmsTable.ownerId, currentUserId(req))))
    .returning();
  if (!deleted.length) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/advisories", async (req, res): Promise<void> => {
  const advisories = await db
    .select()
    .from(advisoriesTable)
    .innerJoin(farmsTable, eq(advisoriesTable.farmId, farmsTable.id))
    .where(eq(farmsTable.ownerId, currentUserId(req)))
    .orderBy(desc(advisoriesTable.createdAt))
    .limit(20);
  res.json(ListAdvisoriesResponse.parse(advisories.map(({ advisories: advisory }) => advisoryResponse(advisory))));
});

router.post("/advisories", async (req, res): Promise<void> => {
  const parsed = GenerateAdvisoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const farm = await db.select().from(farmsTable).where(eq(farmsTable.id, parsed.data.farmId)).limit(1);
  if (farm[0] && farm[0].ownerId !== currentUserId(req)) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }
  if (!farm[0]) {
    res.status(404).json({ error: "Farm not found" });
    return;
  }

  const { cropName, growthStage, soilPh, nitrogenLevel, phosphorusLevel, potassiumLevel, symptoms } = parsed.data;
  const prompt = `You are an expert agronomist. Return only valid JSON with exactly these fields:
healthScore (number 0-100), primaryDiagnosis (string), riskLevel (LOW, MEDIUM, HIGH, or CRITICAL),
fertilizerSchedule (array of objects with daysFromNow number, fertilizerName string, dosagePerAcre string, applicationMethod string),
irrigationPlan (object with waterVolumeLitersPerAcre number, frequencyDays number, notes string),
actionSummary (array of strings).
Analyze this crop: ${cropName}. Growth stage: ${growthStage}. Soil pH: ${soilPh}. N: ${nitrogenLevel}, P: ${phosphorusLevel}, K: ${potassiumLevel}. Symptoms: ${symptoms || "none reported"}.
Make recommendations practical and conservative for a small-to-mid-size farm.`;
  const payload = await generateJson<AdvisoryPayload>(prompt);
  const [advisory] = await db
    .insert(advisoriesTable)
    .values({ farmId: parsed.data.farmId, cropName, advisoryResponse: payload })
    .returning();
  res.status(201).json(GenerateAdvisoryResponse.parse(advisoryResponse(advisory)));
});

router.post("/diagnosis", async (req, res): Promise<void> => {
  const parsed = DiagnoseCropBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const prompt = `You are a crop pathologist. Analyze the attached crop image and return only valid JSON with:
cropName, condition, confidence (0-100), severity (LOW, MEDIUM, HIGH), explanation, actions (array of strings), prevention (array of strings).
Crop: ${parsed.data.cropName}. Context: ${parsed.data.context || "none"}.
Be honest about uncertainty and avoid overclaiming.`;
  const [header, encodedImage] = parsed.data.imageData.split(",", 2);
  const mimeType = header.match(/^data:([^;]+);base64$/)?.[1] || "image/jpeg";
  const clientPayload = await generateJsonFromParts<{
    cropName: string;
    condition: string;
    confidence: number;
    severity: "LOW" | "MEDIUM" | "HIGH";
    explanation: string;
    actions: string[];
    prevention: string[];
  }>([
    { text: prompt },
    { inlineData: { mimeType, data: encodedImage || parsed.data.imageData } },
  ]);
  res.json(DiagnoseCropResponse.parse(clientPayload));
});

router.post("/assistant/messages", async (req, res): Promise<void> => {
  const parsed = SendAssistantMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const content = await generateAssistantReply(parsed.data.message, parsed.data.history || []);
  res.json(SendAssistantMessageResponse.parse({ role: "assistant", content }));
});

export default router;