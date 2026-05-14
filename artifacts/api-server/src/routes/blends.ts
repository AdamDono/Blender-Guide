import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Router } from "express";
import { ai } from "@workspace/integrations-gemini-ai";
import { SuggestBlendsBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GENERATED_DIR = path.join(__dirname, "../public/blends/generated");
fs.mkdirSync(GENERATED_DIR, { recursive: true });

const router = Router();

const pendingImages = new Set<string>();
const failedImages = new Set<string>();

async function generateBlendImage(
  blendId: string,
  blendName: string,
  ingredients: string[]
): Promise<void> {
  if (pendingImages.has(blendId)) return;
  const outputPath = path.join(GENERATED_DIR, `${blendId}.png`);
  if (fs.existsSync(outputPath)) return;

  pendingImages.add(blendId);
  failedImages.delete(blendId);

  try {
    const topIngredients = ingredients.slice(0, 4).join(", ");
    const prompt = `Professional food photography of a delicious smoothie called "${blendName}" made with ${topIngredients}. Beautiful glass on a clean white surface, vibrant colors, soft natural lighting, fresh ingredients artfully arranged around the glass. High quality, appetizing, editorial style.`;
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY not set");
    
    // We try to use Imagen, but handle failures (e.g. paid tier only)
    const imgRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:predict?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: "1:1" },
        }),
      }
    );
    
    if (!imgRes.ok) {
      const errText = await imgRes.text();
      // Detect paid-plan only error
      if (errText.includes("paid plans") || imgRes.status === 403 || imgRes.status === 400) {
        throw new Error("IMAGE_GENERATION_NOT_AVAILABLE");
      }
      throw new Error(`Imagen API error ${imgRes.status}: ${errText}`);
    }
    
    const imgJson = await imgRes.json() as { predictions?: Array<{ bytesBase64Encoded?: string }> };
    const imageBytes = imgJson.predictions?.[0]?.bytesBase64Encoded;
    if (!imageBytes) throw new Error("No image bytes in Imagen response");
    
    const buffer = Buffer.from(imageBytes, "base64");
    fs.writeFileSync(outputPath, buffer);
    logger.info({ blendId }, "Blend image generated via Gemini");
  } catch (err: any) {
    if (err.message === "IMAGE_GENERATION_NOT_AVAILABLE") {
      logger.warn({ blendId }, "Image generation skipped: Paid plan required");
    } else {
      logger.error({ err, blendId }, "Failed to generate blend image");
    }
    failedImages.add(blendId);
  } finally {
    pendingImages.delete(blendId);
  }
}

const POPULAR_BLENDS = [
  {
    id: "green-power",
    name: "Green Power Surge",
    description: "A vibrant green blend packed with leafy greens and tropical fruit for sustained energy.",
    ingredients: [
      { name: "Spinach", amount: "2", unit: "cups" },
      { name: "Banana", amount: "1", unit: "piece" },
      { name: "Mango", amount: "1/2", unit: "cup" },
      { name: "Coconut Water", amount: "1", unit: "cup" },
      { name: "Chia Seeds", amount: "1", unit: "tbsp" },
    ],
    instructions: "Add coconut water first, then spinach, followed by frozen mango and banana. Blend on high for 60 seconds until completely smooth.",
    benefits: ["Boosts energy", "Rich in iron", "Hydrating", "Packed with antioxidants"],
    calories: 220,
    blendTime: "60 seconds",
    speed: "High",
    category: "Smoothie",
    color: "#4CAF50",
    imageUrl: "/api/public/blends/green-power.png",
  },
  {
    id: "berry-blast",
    name: "Triple Berry Blast",
    description: "Antioxidant-rich berry blend with a creamy Greek yogurt base.",
    ingredients: [
      { name: "Mixed Berries", amount: "1", unit: "cup" },
      { name: "Greek Yogurt", amount: "1/2", unit: "cup" },
      { name: "Almond Milk", amount: "3/4", unit: "cup" },
      { name: "Honey", amount: "1", unit: "tbsp" },
      { name: "Flaxseed", amount: "1", unit: "tbsp" },
    ],
    instructions: "Combine almond milk and yogurt first, add frozen berries, honey and flaxseed. Blend on high for 45 seconds.",
    benefits: ["High in antioxidants", "Probiotic-rich", "Heart healthy", "Anti-inflammatory"],
    calories: 185,
    blendTime: "45 seconds",
    speed: "High",
    category: "Smoothie",
    color: "#9C27B0",
    imageUrl: "/api/public/blends/berry-blast.png",
  },
  {
    id: "tropical-paradise",
    name: "Tropical Paradise",
    description: "Escape to the tropics with this sweet mango-pineapple combo.",
    ingredients: [
      { name: "Mango", amount: "1", unit: "cup" },
      { name: "Pineapple", amount: "1/2", unit: "cup" },
      { name: "Banana", amount: "1", unit: "piece" },
      { name: "Coconut Milk", amount: "1/2", unit: "cup" },
      { name: "Lime Juice", amount: "1", unit: "tbsp" },
    ],
    instructions: "Add coconut milk to blender, add all frozen fruits and lime juice. Blend on high for 50 seconds until silky smooth.",
    benefits: ["Immune boosting", "Digestive health", "Vitamin C rich", "Natural energy"],
    calories: 270,
    blendTime: "50 seconds",
    speed: "High",
    category: "Smoothie",
    color: "#FF9800",
    imageUrl: "/api/public/blends/tropical-paradise.png",
  },
  {
    id: "protein-punch",
    name: "Protein Powerhouse",
    description: "Post-workout blend with high protein content to help muscle recovery.",
    ingredients: [
      { name: "Banana", amount: "1", unit: "piece" },
      { name: "Peanut Butter", amount: "2", unit: "tbsp" },
      { name: "Chocolate Protein Powder", amount: "1", unit: "scoop" },
      { name: "Almond Milk", amount: "1", unit: "cup" },
      { name: "Oats", amount: "1/4", unit: "cup" },
    ],
    instructions: "Add almond milk, oats, and protein powder first. Add banana and peanut butter. Blend on medium-high for 60 seconds.",
    benefits: ["Muscle recovery", "High protein", "Sustained energy", "Rich in healthy fats"],
    calories: 380,
    blendTime: "60 seconds",
    speed: "Medium-High",
    category: "Smoothie",
    color: "#795548",
    imageUrl: "/api/public/blends/protein-punch.png",
  },
  {
    id: "golden-glow",
    name: "Golden Glow",
    description: "Anti-inflammatory turmeric and ginger blend for inner radiance.",
    ingredients: [
      { name: "Turmeric", amount: "1", unit: "tsp" },
      { name: "Ginger", amount: "1/2", unit: "inch" },
      { name: "Carrot", amount: "2", unit: "pieces" },
      { name: "Orange", amount: "2", unit: "pieces" },
      { name: "Black Pepper", amount: "1", unit: "pinch" },
    ],
    instructions: "Juice oranges, add carrots, turmeric, ginger and black pepper. Blend on high for 90 seconds. Strain if desired.",
    benefits: ["Anti-inflammatory", "Skin health", "Immune support", "Detoxifying"],
    calories: 140,
    blendTime: "90 seconds",
    speed: "High",
    category: "Juice",
    color: "#FFB300",
    imageUrl: "/api/public/blends/golden-glow.png",
  },
  {
    id: "detox-cleanse",
    name: "Detox Cleanse",
    description: "Refreshing cucumber-mint blend that cleanses and hydrates.",
    ingredients: [
      { name: "Cucumber", amount: "1", unit: "piece" },
      { name: "Fresh Mint", amount: "10", unit: "leaves" },
      { name: "Lemon", amount: "1", unit: "piece" },
      { name: "Apple", amount: "1", unit: "piece" },
      { name: "Celery", amount: "2", unit: "stalks" },
    ],
    instructions: "Add all ingredients with 1/2 cup water. Blend on high for 60 seconds. Strain through fine mesh for clearest result.",
    benefits: ["Detoxifying", "Hydrating", "Digestive health", "Low calorie"],
    calories: 95,
    blendTime: "60 seconds",
    speed: "High",
    category: "Juice",
    color: "#81C784",
    imageUrl: "/api/public/blends/detox-cleanse.png",
  },
];

router.get("/blends/popular", (_req, res) => {
  res.json({ blends: POPULAR_BLENDS });
});

router.get("/blends/generated-image/:id", (req, res) => {
  const { id } = req.params;
  if (!/^[a-z0-9-]+$/.test(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const filePath = path.join(GENERATED_DIR, `${id}.png`);
  if (fs.existsSync(filePath)) {
    res.json({ ready: true, url: `/api/public/blends/generated/${id}.png` });
  } else if (failedImages.has(id)) {
    res.json({ ready: false, failed: true });
  } else {
    res.json({ ready: false });
  }
});

router.post("/blends/suggest", async (req, res) => {
  const parsed = SuggestBlendsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { ingredients, goal, dietaryFilters } = parsed.data;

  const systemPrompt = `You are BlendSmart, an expert nutritionist and blending specialist. 
When given a list of ingredients, you suggest the BEST possible blender combinations.
Always respond with valid JSON matching the exact schema provided.
Be creative but practical — suggest combinations that taste good AND are nutritious.
Include specific blending instructions, speed, and time recommendations.`;

  const dietaryLine = dietaryFilters && dietaryFilters.length > 0
    ? `Dietary requirements (MUST follow strictly): ${dietaryFilters.join(", ")}`
    : "";

  const userPrompt = `Given these ingredients: ${ingredients.join(", ")}
${goal ? `Health goal: ${goal}` : ""}
${dietaryLine}

Suggest 3 distinct and delicious blend combinations. Rules:
- Every blend MUST use the majority of the provided ingredients as its core.
- You may add at most ONE small optional staple (e.g. ice, honey, or a liquid base) only if it meaningfully improves the blend. Do NOT invent unrelated ingredients.
- Each blend should taste noticeably different from the others (vary the ratios or technique, not the ingredient list entirely).
- Calories, blend time, and speed must be realistic and accurate.
${dietaryLine ? `- ALL suggestions MUST comply with: ${dietaryFilters!.join(", ")}. Reject any ingredient that violates these restrictions.` : ""}

Respond with ONLY valid JSON in this exact format:
{
  "blends": [
    {
      "id": "unique-kebab-id",
      "name": "Creative Name",
      "description": "Brief, appetizing description (1-2 sentences)",
      "ingredients": [
        { "name": "Ingredient", "amount": "1", "unit": "cup" }
      ],
      "instructions": "Step-by-step blending instructions",
      "benefits": ["benefit 1", "benefit 2", "benefit 3"],
      "calories": 200,
      "blendTime": "60 seconds",
      "speed": "High",
      "category": "Smoothie",
      "color": "#4CAF50"
    }
  ]
}

Categories: Smoothie, Juice, Soup, Sauce, Nut Butter
Colors should be hex colors that match the blend's appearance.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
      config: { maxOutputTokens: 8192 },
    });

    logger.info("Gemini response received");
    const content = response.text ?? "{}";

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      logger.error({ content }, "No JSON found in OpenAI response");
      res.status(500).json({ error: "Failed to parse AI response" });
      return;
    }

    const result = JSON.parse(jsonMatch[0]);
    res.json(result);

    if (Array.isArray(result.blends)) {
      for (const blend of result.blends) {
        const ingredientNames = (blend.ingredients as Array<{ name: string }>).map((i) => i.name);
        generateBlendImage(blend.id as string, blend.name as string, ingredientNames).catch(() => {});
      }
    }
  } catch (err) {
    logger.error({ err }, "OpenAI call failed");
    res.status(500).json({ error: "Failed to get suggestions" });
  }
});

export default router;
