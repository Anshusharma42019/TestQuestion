"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_path_1 = __importDefault(require("node:path"));
const dotenv_1 = __importDefault(require("dotenv"));
const app_1 = require("./app");
// Load environment variables from backend/.env or the root .env if they exist
dotenv_1.default.config({ path: node_path_1.default.resolve(__dirname, "../../.env") });
dotenv_1.default.config({ path: node_path_1.default.resolve(__dirname, "../../../.env") });
const port = Number(process.env.PORT) || 4000;
const webhookSecret = process.env.WEBHOOK_SECRET ?? "whsec_dev_local_secret_change_me";
const app = (0, app_1.createApp)({ webhookSecret });
app.listen(port, () => {
    console.log(`Fintech Payment API listening on http://localhost:${port}`);
});
