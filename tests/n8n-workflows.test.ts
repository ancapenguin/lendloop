import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

interface N8nNode {
  id: string;
  name: string;
  type: string;
  typeVersion?: number;
  webhookId?: string;
  onError?: string;
  parameters?: Record<string, unknown>;
  retryOnFail?: boolean;
  maxTries?: number;
  waitBetweenTries?: number;
}

interface N8nConnectionTarget {
  node: string;
  type: string;
  index: number;
}

interface N8nWorkflow {
  id: string;
  name: string;
  active: boolean;
  nodes: N8nNode[];
  connections: Record<string, { main?: N8nConnectionTarget[][] }>;
  settings?: {
    errorWorkflow?: string;
    [key: string]: unknown;
  };
}

const ROOT_DIR = path.resolve(__dirname, "..");
const WORKFLOW_DIR = path.join(ROOT_DIR, "n8n/workflows");
const EXPECTED_FILES = [
  "request-notification.json",
  "overdue-reminders.json",
  "error-handler.json",
];
const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function loadWorkflow(filename: string): { raw: string; parsed: N8nWorkflow } {
  const fullPath = path.join(WORKFLOW_DIR, filename);
  const raw = fs.readFileSync(fullPath, "utf8");
  const parsed = JSON.parse(raw) as N8nWorkflow;
  return { raw, parsed };
}

describe("n8n exported workflow JSON integrity, schema, and runtime behavior", () => {
  it("exports all 3 required workflow files as valid JSON with active=false for clean import", () => {
    for (const file of EXPECTED_FILES) {
      const { parsed } = loadWorkflow(file);
      expect(parsed.name).toBeTruthy();
      expect(parsed.active, `${file} must be exported inactive`).toBe(false);
      expect(Array.isArray(parsed.nodes)).toBe(true);
      expect(parsed.nodes.length).toBeGreaterThan(0);
    }
  });

  it("links both primary workflows to the error-handler workflow", () => {
    const errorWf = loadWorkflow("error-handler.json").parsed;
    const reqWf = loadWorkflow("request-notification.json").parsed;
    const overdueWf = loadWorkflow("overdue-reminders.json").parsed;

    expect(
      errorWf.nodes.some((n) => n.type === "n8n-nodes-base.errorTrigger")
    ).toBe(true);
    expect(reqWf.settings?.errorWorkflow).toBe(errorWf.id);
    expect(overdueWf.settings?.errorWorkflow).toBe(errorWf.id);
  });

  it("configures HttpRequest v4.2 nodes with raw JSON body and bounded retries", () => {
    for (const file of EXPECTED_FILES) {
      const { parsed } = loadWorkflow(file);
      const httpNodes = parsed.nodes.filter(
        (n) => n.type === "n8n-nodes-base.httpRequest"
      );
      expect(httpNodes.length).toBeGreaterThan(0);

      for (const node of httpNodes) {
        expect(node.typeVersion, `${file} -> ${node.name}`).toBe(4.2);
        expect(node.retryOnFail, `${file} -> ${node.name}`).toBe(true);
        expect(node.maxTries, `${file} -> ${node.name}`).toBeGreaterThanOrEqual(
          3
        );
        expect(
          node.waitBetweenTries,
          `${file} -> ${node.name}`
        ).toBeGreaterThanOrEqual(1000);

        const params = node.parameters ?? {};
        if (params.sendBody === true) {
          expect(
            params.contentType,
            `${file} -> ${node.name} must use contentType='raw'`
          ).toBe("raw");
          expect(
            params.rawContentType,
            `${file} -> ${node.name} must use rawContentType='application/json'`
          ).toBe("application/json");
          expect(
            typeof params.body === "string" && params.body.length > 0,
            `${file} -> ${node.name} must provide raw body expression`
          ).toBe(true);
        }
      }
    }
  });

  it("validates request-notification webhookId, dynamic HMAC path, immediate 202 ack, Slack/Discord payload, and failed write-back path", () => {
    const { parsed } = loadWorkflow("request-notification.json");

    // 1. Webhook v2 defines a valid UUID webhookId and rawBody=true
    const webhookNode = parsed.nodes.find(
      (n) => n.type === "n8n-nodes-base.webhook"
    );
    expect(webhookNode).toBeDefined();
    expect(webhookNode?.webhookId).toMatch(UUID_V4_PATTERN);
    expect(
      (webhookNode?.parameters?.options as Record<string, unknown> | undefined)
        ?.rawBody
    ).toBe(true);

    // 2. Verify HMAC Signature reads raw binary body, resolves dynamic path, and compares in constant time
    const verifyNode = parsed.nodes.find(
      (n) => n.name === "Verify HMAC Signature"
    );
    const verifyCode = String(verifyNode?.parameters?.jsCode ?? "");
    expect(verifyCode).toContain("getBinaryDataBuffer");
    expect(verifyCode).toContain("item.json.webhookUrl");
    expect(verifyCode).toContain("x-forwarded-uri");
    expect(verifyCode).toContain("timingSafeEqual");
    expect(verifyCode).toContain("JSON.parse(rawBody)");

    // 3. Immediate 202 Accepted response fires directly from IF Signature Valid true branch
    const ackNode = parsed.nodes.find((n) => n.name === "Respond 202 Accepted");
    expect(ackNode).toBeDefined();
    expect(ackNode?.type).toBe("n8n-nodes-base.respondToWebhook");
    expect(
      (ackNode?.parameters?.options as Record<string, unknown> | undefined)
        ?.responseCode
    ).toBe(202);

    const validBranchTargets =
      parsed.connections["IF Signature Valid"]?.main?.[0]?.map((t) => t.node) ??
      [];
    expect(validBranchTargets).toContain("Respond 202 Accepted");
    expect(validBranchTargets).toContain("Build Minimal Notification");

    // 4. Slack/Discord compatible payload fields (text, content, message)
    const buildNode = parsed.nodes.find(
      (n) => n.name === "Build Minimal Notification"
    );
    const buildCode = String(buildNode?.parameters?.jsCode ?? "");
    expect(buildCode).toContain("text: message");
    expect(buildCode).toContain("content: message");
    expect(buildCode).toContain("message,");
    expect(buildCode).toContain("eventId: ev.eventId");
    expect(buildCode).toContain("loanId: ev.loanId");
    expect(buildCode).toContain("status: ev.status");

    // 5. External dispatch uses continueErrorOutput, fullResponse=true (Discord 204 compatibility),
    //    and wires both delivered & failed write-backs to Convex
    const dispatchNode = parsed.nodes.find(
      (n) => n.name === "Dispatch External Notification"
    );
    expect(dispatchNode?.onError).toBe("continueErrorOutput");
    const dispatchFullResponse = (
      dispatchNode?.parameters?.options as
        | { response?: { response?: { fullResponse?: boolean } } }
        | undefined
    )?.response?.response?.fullResponse;
    expect(dispatchFullResponse).toBe(true);

    const dispatchOutputs =
      parsed.connections["Dispatch External Notification"]?.main ?? [];
    expect(dispatchOutputs).toHaveLength(2);
    expect(dispatchOutputs[0].map((t) => t.node)).toContain(
      "Prepare Delivered Write-Back"
    );
    expect(dispatchOutputs[1].map((t) => t.node)).toContain(
      "Prepare Failed Write-Back"
    );

    const failedPrepNode = parsed.nodes.find(
      (n) => n.name === "Prepare Failed Write-Back"
    );
    expect(String(failedPrepNode?.parameters?.jsCode ?? "")).toContain(
      "writebackStatus: 'failed'"
    );

    const signWritebackNode = parsed.nodes.find(
      (n) => n.name === "Sign Notification Write-Back"
    );
    expect(String(signWritebackNode?.parameters?.jsCode ?? "")).toContain(
      "status: input.writebackStatus"
    );
  });

  it("validates overdue-reminders same-day UTC dedup, per-item execution, fullResponse, continueErrorOutput, and failed write-back", () => {
    const { parsed } = loadWorkflow("overdue-reminders.json");

    // 1. Same-day UTC deduplication using lastReminderSentAt before external webhook dispatch
    const splitNode = parsed.nodes.find(
      (n) => n.name === "Split Overdue Loans & Build Idempotency Keys"
    );
    const splitCode = String(splitNode?.parameters?.jsCode ?? "");
    expect(splitCode).toContain("loan.lastReminderSentAt");
    expect(splitCode).toContain("todayUtc");
    expect(splitCode).toContain("overdue:${loan.loanId}:${todayUtc}");

    // 2. All per-item Code nodes run in runOnceForEachItem mode
    for (const nodeName of [
      "Log Reminder Dispatch",
      "Prepare Delivered Reminder Write-Back",
      "Prepare Failed Reminder Write-Back",
      "Prepare Mock Reminder Write-Back",
      "Sign Reminder Status Write-Back",
    ]) {
      const node = parsed.nodes.find((n) => n.name === nodeName);
      expect(node, `${nodeName} must exist`).toBeDefined();
      expect(
        node?.parameters?.mode,
        `${nodeName} must set mode='runOnceForEachItem'`
      ).toBe("runOnceForEachItem");
    }

    // 3. External webhook uses continueErrorOutput, fullResponse=true, and Slack/Discord compatible payload
    const sendNode = parsed.nodes.find(
      (n) => n.name === "Send Overdue Reminder Webhook"
    );
    expect(sendNode?.onError).toBe("continueErrorOutput");
    const sendBody = String(sendNode?.parameters?.body ?? "");
    expect(sendBody).toContain("text: $json.reminderMessage");
    expect(sendBody).toContain("content: $json.reminderMessage");
    expect(sendBody).toContain("message: $json.reminderMessage");
    expect(sendBody).toContain("loanId: $json.loanId");
    expect(sendBody).toContain("idempotencyKey: $json.idempotencyKey");

    const responseOpt = (
      sendNode?.parameters?.options as
        | { response?: { response?: { fullResponse?: boolean } } }
        | undefined
    )?.response?.response?.fullResponse;
    expect(responseOpt).toBe(true);

    // 4. Both success (delivered) and error (failed) outputs wire back into Convex write-back signing
    const sendOutputs =
      parsed.connections["Send Overdue Reminder Webhook"]?.main ?? [];
    expect(sendOutputs).toHaveLength(2);
    expect(sendOutputs[0].map((t) => t.node)).toContain(
      "Prepare Delivered Reminder Write-Back"
    );
    expect(sendOutputs[1].map((t) => t.node)).toContain(
      "Prepare Failed Reminder Write-Back"
    );

    const deliveredPrepNode = parsed.nodes.find(
      (n) => n.name === "Prepare Delivered Reminder Write-Back"
    );
    const failedPrepNode = parsed.nodes.find(
      (n) => n.name === "Prepare Failed Reminder Write-Back"
    );
    const deliveredPrepCode = String(deliveredPrepNode?.parameters?.jsCode ?? "");
    const failedPrepCode = String(failedPrepNode?.parameters?.jsCode ?? "");
    expect(failedPrepCode).toContain("writebackStatus: 'failed'");

    // Strict pairedItem correlation: never fall back to $itemIndex on partial-failure branches
    for (const [label, code] of [
      ["Prepare Delivered Reminder Write-Back", deliveredPrepCode],
      ["Prepare Failed Reminder Write-Back", failedPrepCode],
    ] as const) {
      expect(code, `${label} must correlate via pairedItem`).toContain(
        "$input.item.pairedItem"
      );
      expect(code, `${label} must not fall back to $itemIndex`).not.toContain(
        "$itemIndex"
      );
      expect(
        code,
        `${label} must throw explicit error when pairedItem cannot be resolved`
      ).toContain(
        "Unable to resolve paired overdue loan context for write-back"
      );
    }

    // 5. GET signing includes pathname + search
    const signGetNode = parsed.nodes.find(
      (n) => n.name === "Sign Overdue Query Request"
    );
    const signGetCode = String(signGetNode?.parameters?.jsCode ?? "");
    expect(signGetCode).toContain("parsedUrl.pathname + parsedUrl.search");
    expect(signGetCode).toContain("LENDLOOP_HMAC_SECRET");
  });

  it("contains zero hardcoded secrets, tokens, or real email addresses", () => {
    const forbiddenPatterns = [
      /sk_live_[a-zA-Z0-9]+/,
      /sk_test_[a-zA-Z0-9]{10,}/,
      /pk_live_[a-zA-Z0-9]+/,
      /ghp_[a-zA-Z0-9]+/,
      /Bearer\s+[A-Za-z0-9\-._~+/]+=*/,
      /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
    ];

    for (const file of EXPECTED_FILES) {
      const { raw } = loadWorkflow(file);
      for (const pattern of forbiddenPatterns) {
        expect(
          pattern.test(raw),
          `${file} matched forbidden pattern ${pattern}`
        ).toBe(false);
      }
    }
  });
});

describe("docker-compose.yml security hardening", () => {
  it("binds only localhost, enables execution pruning, and requires mandatory secrets", () => {
    const compose = fs.readFileSync(
      path.join(ROOT_DIR, "docker-compose.yml"),
      "utf8"
    );

    expect(compose).toContain('"127.0.0.1:5678:5678"');
    expect(compose).toContain("EXECUTIONS_DATA_PRUNE=true");
    expect(compose).toContain("EXECUTIONS_DATA_MAX_AGE=168");
    expect(compose).toContain(
      "${N8N_ENCRYPTION_KEY:?Set N8N_ENCRYPTION_KEY in .env}"
    );
    expect(compose).toContain(
      "${LENDLOOP_HMAC_SECRET:?Set LENDLOOP_HMAC_SECRET in .env}"
    );
    expect(compose).toContain(
      "${CONVEX_SITE_URL:?Set CONVEX_SITE_URL in .env}"
    );
  });
});
