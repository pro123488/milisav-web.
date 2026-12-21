// Corre el modelo en un hilo aparte para que la página no se congele mientras la IA piensa.
import { WebWorkerMLCEngineHandler } from "./lib/web-llm.js";

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (msg) => handler.onmessage(msg);
