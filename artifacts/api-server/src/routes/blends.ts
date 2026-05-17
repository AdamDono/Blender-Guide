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
    const prompt = encodeURIComponent(`Professional food photography of a delicious smoothie called "${blendName}" made with ${topIngredients}. Beautiful glass, vibrant colors, soft natural lighting, high quality, appetizing, editorial style.`);
    
    // Pollinations.ai is free and doesn't require an API key
    const imageUrl = `https://image.pollinations.ai/prompt/${prompt}?width=1024&height=1024&nologo=true&seed=${Math.floor(Math.random() * 1000000)}`;
    
    const imgRes = await fetch(imageUrl);
    
    if (!imgRes.ok) {
      throw new Error(`Pollinations API error ${imgRes.status}`);
    }
    
    const arrayBuffer = await imgRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    fs.writeFileSync(outputPath, buffer);
    logger.info({ blendId }, "Blend image generated via Pollinations.ai");
  } catch (err: any) {
    logger.error({ err, blendId }, "Failed to generate blend image via Pollinations");
    failedImages.add(blendId);
  } finally {
    pendingImages.delete(blendId);
  }
}

const POPULAR_BLENDS = [
  {
    id: "green-power",
    name: "Green Power",
    description: "Packed with vitamins and iron, this green machine keeps you energized.",
    ingredients: [
      { name: "Spinach", amount: "2", unit: "cups" },
      { name: "Banana", amount: "1", unit: "piece" },
      { name: "Green Apple", amount: "1", unit: "piece" },
      { name: "Chia Seeds", amount: "1", unit: "tbsp" },
      { name: "Almond Milk", amount: "1", unit: "cup" },
    ],
    instructions: ["Add greens first", "Add fruit and seeds", "Pour liquid and blend on high for 45s"],
    benefits: ["High in Iron", "Fiber rich", "Natural energy"],
    calories: 210,
    protein: 6,
    carbs: 42,
    fat: 4,
    blendTime: "45 seconds",
    speed: "High",
    category: "Smoothie",
    color: "#4CAF50",
    imageUrl: "/api/public/blends/green-power.png",
  },
  {
    id: "berry-blast",
    name: "Berry Blast",
    description: "Antioxidant-rich mixed berries for a sweet and healthy treat.",
    ingredients: [
      { name: "Blueberries", amount: "1/2", unit: "cup" },
      { name: "Strawberries", amount: "1/2", unit: "cup" },
      { name: "Greek Yogurt", amount: "1/2", unit: "cup" },
      { name: "Honey", amount: "1", unit: "tsp" },
    ],
    instructions: ["Add berries", "Add yogurt and sweetener", "Blend on medium-high until smooth"],
    benefits: ["Antioxidants", "Probiotics", "Immunity boost"],
    calories: 185,
    protein: 12,
    carbs: 32,
    fat: 2,
    blendTime: "60 seconds",
    speed: "Medium-High",
    category: "Smoothie",
    color: "#E91E63",
    imageUrl: "/api/public/blends/berry-blast.png",
  },
  {
    id: "tropical-paradise",
    name: "Tropical Paradise",
    description: "Taste the summer with pineapple and coconut.",
    ingredients: [
      { name: "Pineapple", amount: "1", unit: "cup" },
      { name: "Mango", amount: "1/2", unit: "cup" },
      { name: "Coconut Milk", amount: "1", unit: "cup" },
    ],
    instructions: ["Combine all ingredients", "Blend on high until creamy", "Garnish with coconut flakes"],
    benefits: ["Hydration", "Vitamin C", "Digestive health"],
    calories: 240,
    protein: 3,
    carbs: 38,
    fat: 10,
    blendTime: "45 seconds",
    speed: "High",
    category: "Smoothie",
    color: "#FFEB3B",
    imageUrl: "/api/public/blends/tropical-paradise.png",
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

  const prompt = `You are an expert nutritionist and smoothie chef. 
Create 3 unique, delicious, and healthy ${goal || "smoothie"} recipes based on these ingredients: ${ingredients.join(", ")}.
${dietaryFilters ? `Strictly follow these dietary restrictions: ${dietaryFilters.join(", ")}.` : ""}

For each recipe, generate a unique kebab-case ID (e.g., "mango-blast-123").

Each recipe MUST include:
- id: A unique kebab-case string
- name: A catchy, premium name
- description: A short, appetizing description
- ingredients: A list of objects with { name, amount, unit }
- instructions: A list of step-by-step strings
- calories: Total calories (number, e.g., 350)
- protein: Protein in grams (number, e.g., 12) - MUST BE A REALISTIC ESTIMATE, NOT 0
- carbs: Carbohydrates in grams (number, e.g., 45) - MUST BE A REALISTIC ESTIMATE, NOT 0
- fat: Fat in grams (number, e.g., 8) - MUST BE A REALISTIC ESTIMATE, NOT 0
- blendTime: string (e.g., "45 seconds")
- speed: string (e.g., "High")
- benefits: A list of 3 strings
- category: One of [Smoothie, Juice, Soup, Sauce, Nut Butter]
- color: A hex code representing the blend's color
- recommendations: A list of 1-2 strings suggesting optional items to "level up" the blend (e.g. "Add a pinch of cinnamon", "Mix in protein powder")

Return ONLY a JSON object with a "blends" array. No other text. 
IMPORTANT: Do not return 0 for macros. Calculate realistic estimates based on the ingredients provided.`;

  // Retry with exponential backoff to handle transient 429 rate limits
  const MAX_RETRIES = 3;
  let lastErr: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        contents: prompt,
        model: "gemini-2.5-flash",
      });

      const content = response.text ?? "{}";
      const jsonMatch = content.match(/\{[\s\S]*\}/);

      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        console.log("--- AI RESPONSE DEBUG ---");
        console.log(JSON.stringify(result.blends?.[0], null, 2));

        if (Array.isArray(result.blends)) {
          for (const blend of result.blends) {
            try {
              await db.insert(blends).values({
                id: blend.id,
                name: blend.name,
                description: blend.description,
                ingredients: blend.ingredients,
                instructions: blend.instructions,
                benefits: blend.benefits,
                calories: blend.calories,
                blendTime: blend.blendTime,
                speed: blend.speed,
                category: blend.category,
                color: blend.color,
                imageUrl: blend.imageUrl || null,
              }).onConflictDoNothing();
            } catch (e) {
              console.error("Failed to cache blend:", e);
            }

            const ingredientNames = (blend.ingredients as Array<{ name: string }>).map((i) => i.name);
            generateBlendImage(blend.id as string, blend.name as string, ingredientNames).catch(() => {});
          }
        }

        res.json(result);
        return;
      } else {
        res.status(500).json({ error: "Failed to parse AI response" });
        return;
      }
    } catch (err: any) {
      lastErr = err;
      const isRateLimit = err?.status === 429 || err?.message?.includes("429");

      if (isRateLimit && attempt < MAX_RETRIES) {
        const delay = 2000 * Math.pow(2, attempt - 1); // 2s, 4s, 8s
        logger.warn({ attempt, delay }, `Gemini rate limited (429), retrying in ${delay}ms...`);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }

      logger.error({ err }, "AI call failed");

      if (isRateLimit) {
        res.status(429).json({ error: "AI service is busy, please try again in a moment." });
      } else {
        res.status(500).json({ error: "Failed to get suggestions" });
      }
      return;
    }
  }
});

export default router;
