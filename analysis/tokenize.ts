import { encode } from "gpt-tokenizer";

// ============================================================
// CROSS-LANGUAGE EFFICIENCY ANALYSIS FOR LLM COMMUNICATION
// ============================================================
// Measures: tokens per concept, grammar overhead, information density
// Languages: English, Chinese, Spanish, Japanese, Stripped English

interface Sample {
  concept: string;
  en: string;
  zh: string;
  es: string;
  ja: string;
  stripped: string; // Optimal compressed form
}

const samples: Sample[] = [
  {
    concept: "Read a file",
    en: "Read the file at src/index.ts",
    zh: "读取文件 src/index.ts",
    es: "Lee el archivo en src/index.ts",
    ja: "src/index.tsのファイルを読む",
    stripped: "read src/index.ts",
  },
  {
    concept: "Find exported functions",
    en: "Find all exported functions in the file",
    zh: "查找文件中所有导出的函数",
    es: "Encuentra todas las funciones exportadas en el archivo",
    ja: "ファイル内のエクスポートされた関数をすべて見つける",
    stripped: "find exported fns",
  },
  {
    concept: "Fix a bug then test",
    en: "Fix the null email bug in the login function and then run the tests",
    zh: "修复登录函数中的空邮件错误然后运行测试",
    es: "Arregla el error de email nulo en la función de inicio de sesión y luego ejecuta las pruebas",
    ja: "ログイン関数のnullメールバグを修正してからテストを実行する",
    stripped: "fix login fn null email; run tests",
  },
  {
    concept: "Create a component",
    en: "Create a new React component called UserProfile with name and age props",
    zh: "创建一个名为UserProfile的React组件包含name和age属性",
    es: "Crea un nuevo componente React llamado UserProfile con las propiedades name y age",
    ja: "nameとageのプロパティを持つUserProfileという新しいReactコンポーネントを作成する",
    stripped: "create UserProfile react comp props name age",
  },
  {
    concept: "Describe what was found",
    en: "I found three exported functions: handleClick, handleSubmit, and handleReset",
    zh: "找到三个导出函数：handleClick、handleSubmit和handleReset",
    es: "Encontré tres funciones exportadas: handleClick, handleSubmit y handleReset",
    ja: "エクスポートされた関数を3つ見つけました：handleClick、handleSubmit、handleReset",
    stripped: "3 exported fns: handleClick handleSubmit handleReset",
  },
  {
    concept: "Delete file and update imports",
    en: "Delete the deprecated utils.js file and remove all imports of it from the codebase",
    zh: "删除已弃用的utils.js文件并从代码库中移除所有对它的导入",
    es: "Elimina el archivo obsoleto utils.js y quita todas las importaciones de él en el código",
    ja: "非推奨のutils.jsファイルを削除し、コードベースからそのインポートをすべて削除する",
    stripped: "rm utils.js; rm all imports of utils",
  },
  {
    concept: "Check status and report",
    en: "Please check if the database connection is working and let me know the status",
    zh: "请检查数据库连接是否正常并告诉我状态",
    es: "Por favor verifica si la conexión a la base de datos funciona y dime el estado",
    ja: "データベース接続が機能しているか確認してステータスを教えてください",
    stripped: "check db connection status",
  },
  {
    concept: "Error response",
    en: "I encountered an error: the file was not found at the specified path",
    zh: "遇到错误：在指定路径未找到文件",
    es: "Encontré un error: no se encontró el archivo en la ruta especificada",
    ja: "エラーが発生しました：指定されたパスにファイルが見つかりませんでした",
    stripped: "err: file not found",
  },
  {
    concept: "Acknowledge and proceed",
    en: "I understand your request. Let me start by reading the relevant files to understand the current implementation.",
    zh: "我理解你的需求。让我先读取相关文件来了解当前的实现。",
    es: "Entiendo tu solicitud. Déjame empezar leyendo los archivos relevantes para entender la implementación actual.",
    ja: "あなたのリクエストを理解しました。現在の実装を理解するために、関連ファイルを読むことから始めましょう。",
    stripped: "", // THIS ENTIRE MESSAGE IS WASTE — should be silent
  },
  {
    concept: "Multi-step task completion",
    en: "I've made the following changes: First, I updated the validateToken function to check the exp claim. Second, I added a new TokenExpiredError class. Third, I updated the error handler to return 401. All 24 tests pass.",
    zh: "我做了以下更改：首先更新了validateToken函数以检查exp声明。其次添加了新的TokenExpiredError类。第三更新了错误处理程序返回401。全部24个测试通过。",
    es: "He realizado los siguientes cambios: Primero, actualicé la función validateToken para verificar la claim exp. Segundo, agregué una nueva clase TokenExpiredError. Tercero, actualicé el manejador de errores para devolver 401. Las 24 pruebas pasan.",
    ja: "以下の変更を行いました：まず、validateToken関数を更新してexpクレームをチェックするようにしました。次に、新しいTokenExpiredErrorクラスを追加しました。3番目に、エラーハンドラーを更新して401を返すようにしました。24個のテストすべて合格。",
    stripped: "done. validateToken+exp-check, +TokenExpiredError, err→401. tests 24/24",
  },
];

// Grammar-only tokens (carry no semantic content)
const grammarAnalysis = {
  en: {
    articles: ["the", "a", "an"],
    prepositions: ["in", "at", "on", "to", "of", "for", "with", "by", "from", "about", "into"],
    auxiliaries: ["is", "are", "was", "were", "have", "has", "do", "does", "did", "will", "would", "could", "should", "can", "may", "might"],
    conjunctions: ["and", "but", "or", "so", "then", "that", "if"],
    fillers: ["please", "just", "really", "very", "actually", "basically", "simply"],
    narration: ["I'll", "let me", "I can see", "I found", "I understand", "here's", "I've", "I encountered", "I made"],
  },
  zh: {
    particles: ["的", "了", "吗", "呢", "吧", "啊", "着", "过"],
    prepositions: ["在", "从", "向", "到", "把", "被", "对"],
    connectors: ["和", "并", "然后", "但是", "因为"],
    fillers: ["请", "一下"],
    // NO articles, NO conjugation, NO plural markers
  },
  es: {
    articles: ["el", "la", "los", "las", "un", "una", "unos", "unas"],
    prepositions: ["en", "de", "a", "por", "para", "con", "sin", "sobre", "desde"],
    // Verb conjugation IS overhead — same verb has ~50+ forms
    // Gender agreement doubles adjective forms
    fillers: ["por favor"],
  },
  ja: {
    particles: ["は", "が", "を", "に", "で", "の", "と", "も", "から", "まで", "へ"],
    // Can drop subject AND object aggressively
    // NO articles, NO plural
    // Honorific overhead (but droppable for AI)
    fillers: ["ください", "ましょう"],
  },
};

console.log("╔════════════════════════════════════════════════════════════════╗");
console.log("║       CROSS-LANGUAGE LLM EFFICIENCY ANALYSIS                 ║");
console.log("╚════════════════════════════════════════════════════════════════╝\n");

// Analyze each sample
let totals = { en: 0, zh: 0, es: 0, ja: 0, stripped: 0 };
let count = 0;

for (const sample of samples) {
  const tokens = {
    en: encode(sample.en).length,
    zh: encode(sample.zh).length,
    es: encode(sample.es).length,
    ja: encode(sample.ja).length,
    stripped: sample.stripped ? encode(sample.stripped).length : 0,
  };

  totals.en += tokens.en;
  totals.zh += tokens.zh;
  totals.es += tokens.es;
  totals.ja += tokens.ja;
  totals.stripped += tokens.stripped;
  count++;

  const min = Math.min(tokens.en, tokens.zh, tokens.es, tokens.ja);
  const winner = tokens.en === min ? "EN" : tokens.zh === min ? "ZH" : tokens.es === min ? "ES" : "JA";

  console.log(`▸ ${sample.concept}`);
  console.log(`  EN: ${String(tokens.en).padStart(3)} tokens │ "${sample.en}"`);
  console.log(`  ZH: ${String(tokens.zh).padStart(3)} tokens │ "${sample.zh}"`);
  console.log(`  ES: ${String(tokens.es).padStart(3)} tokens │ "${sample.es}"`);
  console.log(`  JA: ${String(tokens.ja).padStart(3)} tokens │ "${sample.ja}"`);
  if (sample.stripped) {
    console.log(`  ⚡: ${String(tokens.stripped).padStart(3)} tokens │ "${sample.stripped}"`);
  } else {
    console.log(`  ⚡:   0 tokens │ (ELIMINATED — zero-value message)`);
  }
  console.log(`  Winner: ${winner} │ Stripped saves: ${tokens.en > 0 ? Math.round((1 - tokens.stripped / tokens.en) * 100) : 100}% vs English`);
  console.log();
}

console.log("════════════════════════════════════════════════════════════════");
console.log("TOTALS (across all samples):");
console.log(`  English:  ${totals.en} tokens (baseline)`);
console.log(`  Chinese:  ${totals.zh} tokens (${Math.round((1 - totals.zh / totals.en) * 100)}% ${totals.zh < totals.en ? "less" : "more"} than English)`);
console.log(`  Spanish:  ${totals.es} tokens (${Math.round((1 - totals.es / totals.en) * 100)}% ${totals.es < totals.en ? "less" : "more"} than English)`);
console.log(`  Japanese: ${totals.ja} tokens (${Math.round((1 - totals.ja / totals.en) * 100)}% ${totals.ja < totals.en ? "less" : "more"} than English)`);
console.log(`  Stripped: ${totals.stripped} tokens (${Math.round((1 - totals.stripped / totals.en) * 100)}% less than English)`);
console.log();

const ratio = totals.en / totals.stripped;
console.log(`⚡ STRIPPED EFFICIENCY: ${ratio.toFixed(1)}x fewer tokens than English`);
console.log(`  (And this is JUST syntax — protocol rules eliminating`);
console.log(`   narration, acks, and round-trips add another 10-30x)`);
console.log();

// Per-language structural analysis
console.log("════════════════════════════════════════════════════════════════");
console.log("STRUCTURAL ANALYSIS — What each language wastes/saves:\n");

console.log("ENGLISH:");
console.log("  Wastes: articles (the/a/an), auxiliary verbs, prepositions, narration");
console.log("  Saves:  Technical vocab is 1 token (best tokenizer coverage for code)");
console.log("  Best feature for LLM: compound nouns without particles (error handling, null check)");
console.log();

console.log("CHINESE (中文):");
console.log("  Wastes: Very little — minimal grammar overhead");
console.log("  Saves:  No articles, no conjugation, no plurals, subjects droppable");
console.log("  Best feature for LLM: zero-grammar topic-comment structure (topic first, comment after)");
console.log("  Caveat: Tokenizers less optimized for Chinese = more bytes per concept");
console.log();

console.log("SPANISH (Español):");
console.log("  Wastes: Most of any language — articles+gender, verb conjugation, agreement markers");
console.log("  Saves:  Pro-drop (can drop subject pronouns — verb encodes person)");
console.log("  Best feature for LLM: person-encoding in verbs (no separate pronoun needed)");
console.log();

console.log("JAPANESE (日本語):");
console.log("  Wastes: Particles (は が を に で), honorific overhead");
console.log("  Saves:  Most aggressive pro-drop — drops BOTH subject AND object when inferrable");
console.log("  Best feature for LLM: radical omission — can say more with less by dropping everything contextual");
console.log();

console.log("════════════════════════════════════════════════════════════════");
console.log("OPTIMAL MIX — Take the best of each:\n");
console.log("  FROM ENGLISH:   Technical vocabulary (best tokenization for code terms)");
console.log("  FROM CHINESE:   No articles, no conjugation, topic-comment structure");
console.log("  FROM JAPANESE:  Aggressive omission of subject/object/context");
console.log("  FROM NONE:      Narration, acknowledgment, hedging (eliminate entirely)");
console.log();
console.log("  Result: English words + Chinese grammar + Japanese omission + zero fluff");
console.log("  = Stripped communication as shown above");
