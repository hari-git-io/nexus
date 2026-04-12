import { useState, useRef, useEffect } from "react";

const INGREDIENT_DICTIONARY = {
  "all": [
    // Proteins & Meats
    "chicken", "chicken breast", "chicken thighs", "ground chicken", "turkey", "beef", "ground beef", "pork", "lamb", "fish", "salmon", "cod", "tilapia", "tuna", "prawns", "shrimp", "crab", "lobster", "eggs", "paneer", "tofu", "tempeh", "chickpeas", "kidney beans", "moong beans", "lentils", "chana dal", "urad dal", "toor dal",
    
    // Vegetables
    "onion", "red onion", "spring onions", "garlic", "ginger", "tomato", "cherry tomato", "bell pepper", "red pepper", "green pepper", "broccoli", "cauliflower", "cabbage", "carrots", "potato", "sweet potato", "spinach", "kale", "lettuce", "cucumber", "zucchini", "asparagus", "green beans", "peas", "corn", "mushrooms", "celery", "leek", "brinjal", "eggplant", "okra", "bitter gourd", "ridge gourd", "bottle gourd", "raw banana", "drumstick", "fenugreek leaves", "methi", "coriander leaves", "cilantro",
    
    // Spices & Seasonings
    "turmeric", "cumin seeds", "mustard seeds", "curry leaves", "garam masala", "chana dal", "asafoetida", "hing", "cardamom", "cloves", "cinnamon", "bay leaves", "black pepper", "red chilli", "green chilli", "dried red chilli", "kashmiri chilli", "chilli powder", "paprika", "amchur", "fenugreek", "oregano", "basil", "thyme", "rosemary", "parsley", "salt", "black cumin", "fenugreek seeds",
    
    // Dairy & Eggs
    "milk", "yogurt", "cream", "butter", "ghee", "cheddar cheese", "mozzarella", "parmesan", "paneer", "coconut milk", "coconut cream",
    
    // Oils & Fats
    "olive oil", "mustard oil", "sesame oil", "groundnut oil", "vegetable oil", "coconut oil",
    
    // Grains & Flours
    "rice", "basmati rice", "idli rice", "jasmine rice", "brown rice", "white rice", "pasta", "penne", "spaghetti", "noodles", "bread", "sourdough", "wheat flour", "atta", "besan", "chickpea flour", "maida", "semolina", "rava", "poha", "oats", "cornmeal", "polenta",
    
    // Fruits
    "lemon", "lime", "orange", "apple", "banana", "mango", "pomegranate", "pomegranate seeds", "grapes", "berries", "strawberry", "blueberry", "coconut",
    
    // Condiments & Sauces
    "soy sauce", "worcestershire sauce", "dijon mustard", "mayonnaise", "ketchup", "apple cider vinegar", "vinegar", "lime juice", "tamarind", "tamarind paste",
    
    // Stocks & Broths
    "chicken stock", "beef stock", "vegetable stock", "fish stock",
    
    // Nuts & Seeds
    "almonds", "cashews", "peanuts", "walnuts", "sesame seeds", "sunflower seeds", "pumpkin seeds"
  ]
};

const CUISINE_PRESETS = {
  "Indian": ["Onion", "Tomato", "Chilli Powder", "Ginger", "Garlic", "Turmeric Powder", "Mustard Seeds", "Curry Leaves", "Coriander Leaves", "Cooking Oil"],
  "British": ["Onion", "Garlic", "Tomato", "Potatoes", "Carrots", "Celery", "Bay Leaves", "Black Pepper", "Salt", "Olive Oil"],
  "American": ["Onion", "Garlic", "Bell Pepper", "Tomato", "Ground Beef", "Cheddar Cheese", "Black Pepper", "Salt", "Butter", "Chicken"],
  "Mediterranean": ["Onion", "Garlic", "Tomato", "Olive Oil", "Lemon", "Basil", "Oregano", "Salt", "Black Pepper", "Feta Cheese"],
  "Chinese": ["Garlic", "Ginger", "Soy Sauce", "Soy Sauce", "Spring Onions", "Sesame Oil", "Rice", "Black Pepper", "Cooking Oil", "Bell Pepper"],
  "Surprise Me": ["Onion", "Garlic", "Tomato", "Salt", "Black Pepper", "Olive Oil", "Lemon", "Ginger", "Carrots", "Potatoes"]
};

const priorityColors = { HIGH: "#ff4d6d", MED: "#ffd166", LOW: "#06d6a0" };
const priorityGlow = { HIGH: "rgba(255,77,109,0.4)", MED: "rgba(255,209,102,0.4)", LOW: "rgba(6,214,160,0.4)" };

function getIngredientSuggestions(input, cuisineStyle) {
  if (input.length < 3) return [];
  const lowerInput = input.toLowerCase();
  const dict = INGREDIENT_DICTIONARY["all"];
  return dict.filter(ing => ing.toLowerCase().includes(lowerInput)).slice(0, 3);
}

function StepIndicator({ currentStep, totalSteps }) {
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 20, justifyContent: "center" }}>
      {Array.from({ length: totalSteps }).map((_, i) => (
        <div key={i} style={{
          width: 28, height: 28, borderRadius: "50%",
          background: i < currentStep ? "rgba(6,214,160,0.3)" : i === currentStep ? "rgba(0,245,255,0.2)" : "rgba(0,245,255,0.05)",
          border: `1px solid ${i <= currentStep ? (i === currentStep ? "#00f5ff" : "#06d6a0") : "rgba(0,245,255,0.1)"}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: "'Share Tech Mono', monospace", fontSize: "11px",
          color: i <= currentStep ? "#00f5ff" : "rgba(0,245,255,0.3)",
          transition: "all 0.3s"
        }}>
          {i + 1}
        </div>
      ))}
    </div>
  );
}

function OptionButton({ label, selected, onClick }) {
  return (
    <button onClick={onClick} style={{
      background: selected ? "rgba(0,245,255,0.15)" : "rgba(0,245,255,0.05)",
      border: `1px solid ${selected ? "rgba(0,245,255,0.5)" : "rgba(0,245,255,0.2)"}`,
      borderRadius: "6px", padding: "10px 16px", cursor: "pointer",
      fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: "13px",
      color: selected ? "#00f5ff" : "rgba(0,245,255,0.6)",
      transition: "all 0.2s", boxShadow: selected ? "0 0 15px rgba(0,245,255,0.2)" : "none"
    }}>
      {label}
    </button>
  );
}

export default function MealPrepWizard({ apiKey }) {
  const [step, setStep] = useState(1);
  const [meal, setMeal] = useState("");
  const [numPeople, setNumPeople] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [indianSubStyle, setIndianSubStyle] = useState("");
  const [ingredients, setIngredients] = useState([]);
  const [currentIngredient, setCurrentIngredient] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [prepTime, setPrepTime] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [recipeDetails, setRecipeDetails] = useState(null);
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [usedCuisineIngredients, setUsedCuisineIngredients] = useState([]);
  const suggestionsRef = useRef(null);

  const cuisineFullName = cuisine === "Surprise Me" ? "Surprise Me" : 
    cuisine === "Indian" && indianSubStyle ? `Indian — ${indianSubStyle}` : cuisine;

  useEffect(() => {
    if (!currentIngredient) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const newSuggestions = getIngredientSuggestions(currentIngredient, cuisineFullName);
    setSuggestions(newSuggestions);
    setShowSuggestions(newSuggestions.length > 0);
  }, [currentIngredient, cuisineFullName]);

  async function fetchRecipes() {
    if (!apiKey) return;
    setLoadingRecipes(true);
    const ingredientsList = ingredients.join(", ");
    const prompt = `You are a helpful meal prep assistant. Based on the following:
- Meal: ${meal}
- Cuisine: ${cuisineFullName}
- People: ${numPeople}
- Ingredients available: ${ingredientsList}
- Prep time: ${prepTime}

Suggest exactly 5 suitable recipes. You can use a subset of the available ingredients (not all are required). Return ONLY a JSON array with no markdown or preamble, like:
[
  { "name": "Recipe Name", "description": "One sentence description", "youtubeQuery": "Recipe Name cooking video" },
  ...
]`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }]
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const raw = data.content.find(b => b.type === "text")?.text || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setRecipes(parsed);
    } catch (e) {
      console.error(e);
      setRecipes([]);
    }
    setLoadingRecipes(false);
  }

  async function fetchRecipeDetails(recipeName) {
    if (!apiKey) { alert("API key not found. Please set your API key."); return; }
    setLoadingDetails(true);
    const ingredientsList = ingredients.join(", ");
    const prompt = `Give me a detailed step-by-step meal prep guide for ${recipeName} for ${numPeople} people, ${cuisineFullName}, using the available ingredients: ${ingredientsList}. You can use a subset of these ingredients if needed. Format the response as a JSON object:
{
  "title": "...",
  "servings": ...,
  "prepTime": "...",
  "ingredients": [{"item": "...", "quantity": "..."}],
  "steps": [{"step": 1, "instruction": "..."}],
  "tips": "..."
}
Return ONLY the JSON, no markdown or preamble.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }]
        })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const raw = data.content.find(b => b.type === "text")?.text || "";
      if (!raw) throw new Error("No response content from API");
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setRecipeDetails(parsed);
    } catch (e) {
      console.error("Error fetching recipe details:", e);
      alert("Failed to load recipe details. Please try again. Error: " + e.message);
      setRecipeDetails(null);
    }
    setLoadingDetails(false);
  }

  function addIngredient(ing) {
    if (!ingredients.includes(ing)) {
      setIngredients([...ingredients, ing]);
    }
    setCurrentIngredient("");
    setSuggestions([]);
    setShowSuggestions(false);
  }

  function addPresetIngredient(ing) {
    addIngredient(ing);
    // Mark this ingredient as used in the preset
    if (!usedCuisineIngredients.includes(ing)) {
      setUsedCuisineIngredients([...usedCuisineIngredients, ing]);
    }
  }

  function removeIngredient(ing) {
    setIngredients(ingredients.filter(i => i !== ing));
  }

  function nextStep() {
    if (step === 1 && !meal) return;
    if (step === 2 && !numPeople) return;
    if (step === 3 && !cuisine) return;
    if (step === 3 && cuisine === "Indian" && !indianSubStyle) return;
    if (step === 4 && ingredients.length === 0) return;
    if (step === 5 && !prepTime) return;
    
    if (step === 5) {
      fetchRecipes();
      setStep(6);
    } else {
      setStep(step + 1);
    }
  }

  function reset() {
    setStep(1);
    setMeal("");
    setNumPeople("");
    setCuisine("");
    setIndianSubStyle("");
    setIngredients([]);
    setCurrentIngredient("");
    setPrepTime("");
    setRecipes([]);
    setSelectedRecipe(null);
    setRecipeDetails(null);
    setUsedCuisineIngredients([]);
  }

  // Step 1: Meal Type
  if (step === 1) {
    return (
      <div style={{ animation: "fadeSlideUp 0.3s ease" }}>
        <StepIndicator currentStep={1} totalSteps={7} />
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
          borderRadius: "12px", padding: "24px", marginBottom: 20
        }}>
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.5)", marginBottom: 16, letterSpacing: "0.1em"
          }}>
            ◈ STEP 1 / 7
          </div>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "16px",
            color: "#00f5ff", marginBottom: 20
          }}>
            What meal are you prepping for?
          </h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {["Breakfast", "Lunch", "Dinner", "Snack"].map(m => (
              <OptionButton
                key={m}
                label={m}
                selected={meal === m}
                onClick={() => setMeal(m)}
              />
            ))}
          </div>
          <button onClick={nextStep} disabled={!meal} style={{
            marginTop: 24, background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
            borderRadius: "6px", padding: "10px 24px", cursor: meal ? "pointer" : "not-allowed",
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
            color: "#00f5ff", letterSpacing: "0.1em", opacity: meal ? 1 : 0.4,
            transition: "all 0.2s"
          }}>
            NEXT →
          </button>
        </div>
      </div>
    );
  }

  // Step 2: Number of People
  if (step === 2) {
    return (
      <div style={{ animation: "fadeSlideUp 0.3s ease" }}>
        <StepIndicator currentStep={2} totalSteps={7} />
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
          borderRadius: "12px", padding: "24px", marginBottom: 20
        }}>
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.5)", marginBottom: 16, letterSpacing: "0.1em"
          }}>
            ◈ STEP 2 / 7
          </div>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "16px",
            color: "#00f5ff", marginBottom: 20
          }}>
            How many people are you cooking for?
          </h2>
          <input
            type="number"
            min="1"
            value={numPeople}
            onChange={e => setNumPeople(e.target.value)}
            placeholder="e.g. 2"
            style={{
              width: "100%", maxWidth: 200, background: "rgba(0,245,255,0.04)",
              border: "1px solid rgba(0,245,255,0.2)", borderRadius: "6px",
              padding: "12px 16px", fontFamily: "'Share Tech Mono', monospace",
              fontSize: "13px", color: "#e0f7ff", marginBottom: 24
            }}
          />
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep(1)} style={{
              background: "transparent", border: "1px solid rgba(0,245,255,0.2)",
              borderRadius: "6px", padding: "10px 24px", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "rgba(0,245,255,0.6)", letterSpacing: "0.1em"
            }}>
              ← BACK
            </button>
            <button onClick={nextStep} disabled={!numPeople} style={{
              background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
              borderRadius: "6px", padding: "10px 24px", cursor: numPeople ? "pointer" : "not-allowed",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "#00f5ff", letterSpacing: "0.1em", opacity: numPeople ? 1 : 0.4,
              transition: "all 0.2s"
            }}>
              NEXT →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 3: Cuisine Style
  if (step === 3) {
    return (
      <div style={{ animation: "fadeSlideUp 0.3s ease" }}>
        <StepIndicator currentStep={3} totalSteps={7} />
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
          borderRadius: "12px", padding: "24px", marginBottom: 20
        }}>
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.5)", marginBottom: 16, letterSpacing: "0.1em"
          }}>
            ◈ STEP 3 / 7
          </div>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "16px",
            color: "#00f5ff", marginBottom: 20
          }}>
            What style of cooking?
          </h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
            {["Indian", "British", "American", "Mediterranean", "Chinese", "Surprise Me"].map(c => (
              <OptionButton
                key={c}
                label={c}
                selected={cuisine === c}
                onClick={() => {
                  setCuisine(c);
                  setIndianSubStyle("");
                  setUsedCuisineIngredients([]);
                }}
              />
            ))}
          </div>

          {cuisine === "Indian" && (
            <div style={{
              background: "rgba(0,245,255,0.04)", border: "1px solid rgba(0,245,255,0.15)",
              borderRadius: "8px", padding: "16px", marginBottom: 20, animation: "fadeSlideUp 0.2s ease"
            }}>
              <div style={{
                fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: "12px",
                color: "#00f5ff", marginBottom: 12, letterSpacing: "0.08em"
              }}>
                Which Indian style?
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {["South Indian — Tamil Style", "South Indian — General", "North Indian"].map(s => (
                  <OptionButton
                    key={s}
                    label={s}
                    selected={indianSubStyle === s}
                    onClick={() => setIndianSubStyle(s)}
                  />
                ))}
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep(2)} style={{
              background: "transparent", border: "1px solid rgba(0,245,255,0.2)",
              borderRadius: "6px", padding: "10px 24px", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "rgba(0,245,255,0.6)", letterSpacing: "0.1em"
            }}>
              ← BACK
            </button>
            <button onClick={nextStep} disabled={!cuisine || (cuisine === "Indian" && !indianSubStyle)} style={{
              background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
              borderRadius: "6px", padding: "10px 24px",
              cursor: cuisine && (cuisine !== "Indian" || indianSubStyle) ? "pointer" : "not-allowed",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "#00f5ff", letterSpacing: "0.1em",
              opacity: cuisine && (cuisine !== "Indian" || indianSubStyle) ? 1 : 0.4,
              transition: "all 0.2s"
            }}>
              NEXT →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 4: Ingredients with Presets and Autocomplete
  if (step === 4) {
    const presetList = CUISINE_PRESETS[cuisine] || CUISINE_PRESETS["Surprise Me"] || [];
    const availablePresets = presetList.filter(ing => !usedCuisineIngredients.includes(ing)).slice(0, 5);

    return (
      <div style={{ animation: "fadeSlideUp 0.3s ease" }}>
        <StepIndicator currentStep={4} totalSteps={7} />
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
          borderRadius: "12px", padding: "24px", marginBottom: 20
        }}>
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.5)", marginBottom: 16, letterSpacing: "0.1em"
          }}>
            ◈ STEP 4 / 7
          </div>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "16px",
            color: "#00f5ff", marginBottom: 20
          }}>
            What ingredients do you have?
          </h2>

          {/* Preset Ingredient Pills */}
          {availablePresets.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={{
                fontFamily: "'Share Tech Mono', monospace", fontSize: "11px",
                color: "rgba(0,245,255,0.5)", marginBottom: 12, letterSpacing: "0.05em"
              }}>
                ◈ QUICK ADD — {cuisine} ESSENTIALS:
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                {availablePresets.map(ing => (
                  <button
                    key={ing}
                    onClick={() => addPresetIngredient(ing)}
                    style={{
                      background: "rgba(0,245,255,0.08)", border: "1px solid rgba(0,245,255,0.3)",
                      borderRadius: "20px", padding: "8px 16px",
                      fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
                      color: "#00f5ff", cursor: "pointer",
                      transition: "all 0.2s",
                      boxShadow: "0 0 10px rgba(0,245,255,0.1)"
                    }}
                    onMouseEnter={e => {
                      e.target.style.background = "rgba(0,245,255,0.15)";
                      e.target.style.boxShadow = "0 0 20px rgba(0,245,255,0.25)";
                    }}
                    onMouseLeave={e => {
                      e.target.style.background = "rgba(0,245,255,0.08)";
                      e.target.style.boxShadow = "0 0 10px rgba(0,245,255,0.1)";
                    }}
                  >
                    + {ing}
                  </button>
                ))}
              </div>
            </div>
          )}

          {ingredients.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{
                fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
                color: "rgba(0,245,255,0.4)", marginBottom: 8
              }}>
                Added ingredients:
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {ingredients.map(ing => (
                  <div key={ing} style={{
                    background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
                    borderRadius: "20px", padding: "6px 12px",
                    display: "flex", alignItems: "center", gap: 8,
                    fontFamily: "'Share Tech Mono', monospace", fontSize: "11px", color: "#00f5ff"
                  }}>
                    {ing}
                    <button onClick={() => removeIngredient(ing)} style={{
                      background: "none", border: "none", cursor: "pointer",
                      color: "#ff4d6d", fontSize: 14, padding: 0
                    }}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ position: "relative", marginBottom: 24 }}>
            <input
              type="text"
              value={currentIngredient}
              onChange={e => setCurrentIngredient(e.target.value)}
              onFocus={() => currentIngredient && setShowSuggestions(true)}
              placeholder="Type to search more ingredients (min 3 chars)..."
              style={{
                width: "100%", background: "rgba(0,245,255,0.04)",
                border: "1px solid rgba(0,245,255,0.2)", borderRadius: "6px",
                padding: "12px 16px", fontFamily: "'Share Tech Mono', monospace",
                fontSize: "13px", color: "#e0f7ff", transition: "border-color 0.2s"
              }}
            />
            {showSuggestions && suggestions.length > 0 && (
              <div ref={suggestionsRef} style={{
                position: "absolute", top: "100%", left: 0, right: 0, marginTop: 4,
                background: "rgba(0,10,20,0.95)", border: "1px solid rgba(0,245,255,0.3)",
                borderRadius: "6px", overflow: "hidden", zIndex: 10
              }}>
                {suggestions.map(sug => (
                  <button key={sug} onClick={() => addIngredient(sug)} style={{
                    width: "100%", background: "transparent", border: "none",
                    padding: "10px 16px", textAlign: "left",
                    fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
                    color: "rgba(0,245,255,0.7)", cursor: "pointer",
                    borderBottom: "1px solid rgba(0,245,255,0.1)",
                    transition: "all 0.2s"
                  }}
                    onMouseEnter={e => e.target.style.background = "rgba(0,245,255,0.1)"}
                    onMouseLeave={e => e.target.style.background = "transparent"}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep(3)} style={{
              background: "transparent", border: "1px solid rgba(0,245,255,0.2)",
              borderRadius: "6px", padding: "10px 24px", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "rgba(0,245,255,0.6)", letterSpacing: "0.1em"
            }}>
              ← BACK
            </button>
            <button onClick={nextStep} disabled={ingredients.length === 0} style={{
              background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
              borderRadius: "6px", padding: "10px 24px", cursor: ingredients.length > 0 ? "pointer" : "not-allowed",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "#00f5ff", letterSpacing: "0.1em",
              opacity: ingredients.length > 0 ? 1 : 0.4,
              transition: "all 0.2s"
            }}>
              NEXT →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 5: Prep Time
  if (step === 5) {
    return (
      <div style={{ animation: "fadeSlideUp 0.3s ease" }}>
        <StepIndicator currentStep={5} totalSteps={7} />
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
          borderRadius: "12px", padding: "24px", marginBottom: 20
        }}>
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.5)", marginBottom: 16, letterSpacing: "0.1em"
          }}>
            ◈ STEP 5 / 7
          </div>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "16px",
            color: "#00f5ff", marginBottom: 20
          }}>
            How much time do you have?
          </h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {["⚡ 5 mins", "🕐 15 mins", "🕑 30 mins", "🕒 45+ mins"].map(t => (
              <OptionButton
                key={t}
                label={t}
                selected={prepTime === t}
                onClick={() => setPrepTime(t)}
              />
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
            <button onClick={() => setStep(4)} style={{
              background: "transparent", border: "1px solid rgba(0,245,255,0.2)",
              borderRadius: "6px", padding: "10px 24px", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "rgba(0,245,255,0.6)", letterSpacing: "0.1em"
            }}>
              ← BACK
            </button>
            <button onClick={nextStep} disabled={!prepTime} style={{
              background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
              borderRadius: "6px", padding: "10px 24px", cursor: prepTime ? "pointer" : "not-allowed",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "#00f5ff", letterSpacing: "0.1em",
              opacity: prepTime ? 1 : 0.4,
              transition: "all 0.2s"
            }}>
              GENERATE RECIPES →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 6: Recipe Suggestions
  if (step === 6 && !recipeDetails) {
    return (
      <div style={{ animation: "fadeSlideUp 0.3s ease" }}>
        <StepIndicator currentStep={6} totalSteps={7} />
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
          borderRadius: "12px", padding: "24px", marginBottom: 20
        }}>
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.5)", marginBottom: 16, letterSpacing: "0.1em"
          }}>
            ◈ STEP 6 / 7
          </div>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "16px",
            color: "#00f5ff", marginBottom: 20
          }}>
            🍳 Suggested Recipes
          </h2>

          {loadingRecipes || loadingDetails ? (
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <div style={{
                width: 40, height: 40, border: "2px solid rgba(0,245,255,0.2)",
                borderTop: "2px solid #00f5ff", borderRadius: "50%",
                animation: "spin 0.8s linear infinite", margin: "0 auto 16px"
              }} />
              <div style={{
                fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
                color: "rgba(0,245,255,0.6)"
              }}>
                {loadingRecipes ? "Generating recipes..." : "Loading recipe details..."}
              </div>
            </div>
          ) : recipes.length > 0 ? (
            <div>
              {recipes.map((recipe, i) => (
                <div key={i} onClick={() => { setSelectedRecipe(recipe.name); fetchRecipeDetails(recipe.name); }}
                  style={{
                    background: selectedRecipe === recipe.name ? "rgba(0,245,255,0.15)" : "rgba(0,245,255,0.05)",
                    border: `1px solid ${selectedRecipe === recipe.name ? "rgba(0,245,255,0.4)" : "rgba(0,245,255,0.2)"}`,
                    borderRadius: "8px", padding: "16px", marginBottom: 12, cursor: "pointer",
                    transition: "all 0.2s",
                    transform: "translateY(0)"
                  }}
                  onMouseEnter={e => {
                    if (selectedRecipe !== recipe.name) {
                      e.currentTarget.style.background = "rgba(0,245,255,0.1)";
                      e.currentTarget.style.borderColor = "rgba(0,245,255,0.4)";
                    }
                    e.currentTarget.style.boxShadow = "0 0 15px rgba(0,245,255,0.1)";
                  }}
                  onMouseLeave={e => {
                    if (selectedRecipe !== recipe.name) {
                      e.currentTarget.style.background = "rgba(0,245,255,0.05)";
                      e.currentTarget.style.borderColor = "rgba(0,245,255,0.2)";
                    }
                    e.currentTarget.style.boxShadow = "none";
                  }}
                >
                  <div style={{
                    fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "14px",
                    color: "#00f5ff", marginBottom: 6
                  }}>
                    {i + 1}. {recipe.name}
                  </div>
                  <div style={{
                    fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
                    color: "rgba(0,245,255,0.6)"
                  }}>
                    {recipe.description}
                  </div>
                </div>
              ))}
              <button onClick={() => setStep(5)} style={{
                marginTop: 16, background: "transparent", border: "1px solid rgba(0,245,255,0.2)",
                borderRadius: "6px", padding: "10px 24px", cursor: "pointer",
                fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
                color: "rgba(0,245,255,0.6)", letterSpacing: "0.1em"
              }}>
                ← MODIFY PREFERENCES
              </button>
            </div>
          ) : (
            <div style={{
              fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
              color: "rgba(0,245,255,0.5)", textAlign: "center", padding: "20px"
            }}>
              No recipes found. Try adjusting your preferences.
            </div>
          )}
        </div>
      </div>
    );
  }

  // Step 7: Recipe Details
  if (recipeDetails) {
    return (
      <div style={{ animation: "fadeSlideUp 0.3s ease" }}>
        <StepIndicator currentStep={7} totalSteps={7} />
        <div style={{
          background: "rgba(0,10,20,0.8)", border: "1px solid rgba(0,245,255,0.2)",
          borderRadius: "12px", padding: "24px", marginBottom: 20
        }}>
          <div style={{
            fontFamily: "'Share Tech Mono', monospace", fontSize: "10px",
            color: "rgba(0,245,255,0.5)", marginBottom: 16, letterSpacing: "0.1em"
          }}>
            ◈ STEP 7 / 7 — RECIPE DETAILS
          </div>
          <h2 style={{
            fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "18px",
            color: "#00f5ff", marginBottom: 6
          }}>
            {recipeDetails.title || selectedRecipe}
          </h2>
          <div style={{
            display: "flex", gap: 16, marginBottom: 24,
            fontFamily: "'Share Tech Mono', monospace", fontSize: "12px", color: "rgba(0,245,255,0.6)"
          }}>
            <span>🍽️ Servings: {recipeDetails.servings || "N/A"}</span>
            <span>⏱️ Time: {recipeDetails.prepTime || "N/A"}</span>
          </div>

          {recipeDetails.ingredients && recipeDetails.ingredients.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h3 style={{
                fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "14px",
                color: "#06d6a0", marginBottom: 12, letterSpacing: "0.08em"
              }}>
                📋 INGREDIENTS
              </h3>
              <table style={{
                width: "100%", borderCollapse: "collapse",
                fontFamily: "'Share Tech Mono', monospace", fontSize: "12px"
              }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(0,245,255,0.2)" }}>
                    <th style={{ textAlign: "left", padding: "8px 0", color: "rgba(0,245,255,0.5)" }}>Item</th>
                    <th style={{ textAlign: "left", padding: "8px 0", color: "rgba(0,245,255,0.5)" }}>Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {recipeDetails.ingredients.map((ing, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid rgba(0,245,255,0.1)" }}>
                      <td style={{ padding: "8px 0", color: "#e0f7ff" }}>{ing.item}</td>
                      <td style={{ padding: "8px 0", color: "rgba(0,245,255,0.7)" }}>{ing.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {recipeDetails.steps && recipeDetails.steps.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <h3 style={{
                fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "14px",
                color: "#ffd166", marginBottom: 12, letterSpacing: "0.08em"
              }}>
                🔢 STEPS
              </h3>
              {recipeDetails.steps.map(s => (
                <div key={s.step} style={{ marginBottom: 12 }}>
                  <div style={{
                    fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
                    color: "#ffd166", marginBottom: 4
                  }}>
                    Step {s.step}
                  </div>
                  <div style={{
                    fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
                    color: "rgba(0,245,255,0.6)", lineHeight: 1.5
                  }}>
                    {s.instruction}
                  </div>
                </div>
              ))}
            </div>
          )}

          {recipeDetails.tips && (
            <div style={{ marginBottom: 24 }}>
              <h3 style={{
                fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "14px",
                color: "#06d6a0", marginBottom: 12, letterSpacing: "0.08em"
              }}>
                💡 TIPS
              </h3>
              <div style={{
                fontFamily: "'Share Tech Mono', monospace", fontSize: "12px",
                color: "rgba(0,245,255,0.6)", lineHeight: 1.6
              }}>
                {recipeDetails.tips}
              </div>
            </div>
          )}

          <div style={{ marginBottom: 24 }}>
            <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent((recipeDetails.title || selectedRecipe) + " recipe")}`}
              target="_blank" rel="noopener noreferrer"
              style={{
                display: "inline-block", background: "rgba(255,77,109,0.1)",
                border: "1px solid rgba(255,77,109,0.3)", borderRadius: "6px",
                padding: "10px 16px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700,
                fontSize: "13px", color: "#ff4d6d", textDecoration: "none", letterSpacing: "0.1em",
                transition: "all 0.2s"
              }}
              onMouseEnter={e => {
                e.target.style.background = "rgba(255,77,109,0.2)";
                e.target.style.boxShadow = "0 0 15px rgba(255,77,109,0.2)";
              }}
              onMouseLeave={e => {
                e.target.style.background = "rgba(255,77,109,0.1)";
                e.target.style.boxShadow = "none";
              }}
            >
              🎬 WATCH ON YOUTUBE
            </a>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => { setRecipeDetails(null); setSelectedRecipe(null); }} style={{
              background: "transparent", border: "1px solid rgba(0,245,255,0.2)",
              borderRadius: "6px", padding: "10px 24px", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "rgba(0,245,255,0.6)", letterSpacing: "0.1em"
            }}>
              ← BACK TO RECIPES
            </button>
            <button onClick={reset} style={{
              background: "rgba(0,245,255,0.1)", border: "1px solid rgba(0,245,255,0.3)",
              borderRadius: "6px", padding: "10px 24px", cursor: "pointer",
              fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "13px",
              color: "#00f5ff", letterSpacing: "0.1em", transition: "all 0.2s"
            }}>
              ↺ NEW MEAL PREP
            </button>
          </div>
        </div>
      </div>
    );
  }
}
