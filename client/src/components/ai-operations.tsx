import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Bot,
  Check,
  Clock3,
  Coins,
  FileCheck2,
  FlaskConical,
  Gauge,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  TimerReset,
  Workflow,
  UserCheck,
  X,
} from "lucide-react";
import type {
  AiEvaluationRun,
  AiOperation,
  AiOperationAction,
  AiOperationAudit,
  AiOperationDelivery,
} from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

type OperationDetail = {
  operation: AiOperation;
  audits: AiOperationAudit[];
  deliveries: AiOperationDelivery[];
};

type OperationsMetrics = {
  total: number;
  awaitingApproval: number;
  approved: number;
  rejected: number;
  averageDecisionMinutes: number | null;
  analysis: {
    deterministicRuns: number;
    modelRuns: number;
    reportedCostCents: number;
    fallbackCount: number;
    fallbackRate: number | null;
  };
  value: {
    volumeHandled: number;
    workflowCompletionRate: number | null;
    humanMinutesSaved: number;
    estimatedCostSavingCents: number;
    slaImprovement: number | null;
    escalationReduction: number | null;
    assumptions: {
      minutesPerControlledAction: number;
      hourlyStaffCostCents: number;
      label: string;
    };
  };
  handoffs: {
    delivered: number;
    failed: number;
  };
};

const statusClassNames: Record<string, string> = {
  awaiting_approval: "border-amber-400/50 bg-amber-400/10 text-amber-300",
  executing: "border-sky-400/50 bg-sky-400/10 text-sky-300",
  execution_failed: "border-rose-400/50 bg-rose-400/10 text-rose-300",
  approved: "border-emerald-400/50 bg-emerald-400/10 text-emerald-300",
  rejected: "border-rose-400/50 bg-rose-400/10 text-rose-300",
};

const priorityClassNames: Record<string, string> = {
  high: "border-rose-400/50 text-rose-300",
  normal: "border-sky-400/50 text-sky-300",
  low: "border-slate-400/50 text-slate-300",
};

function formatStatus(value: string | null) {
  return (value ?? "awaiting_approval").replaceAll("_", " ");
}

function formatEvent(value: string) {
  return value.replaceAll("_", " ");
}

function actionLabel(action: AiOperationAction) {
  if (action.type === "cancel_booking") return "Cancel linked booking";
  if (action.type === "create_service_request") return "Create service request";
  return "Manual follow-up required";
}

export default function AiOperations() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: operations = [], isLoading: operationsLoading } = useQuery<AiOperation[]>({
    queryKey: ["/api/ai-operations"],
    queryFn: async () => {
      const response = await fetch("/api/ai-operations");
      if (!response.ok) throw new Error("Unable to load the operations queue");
      return response.json();
    },
  });

  const { data: metrics } = useQuery<OperationsMetrics>({
    queryKey: ["/api/ai-operations/metrics"],
    queryFn: async () => {
      const response = await fetch("/api/ai-operations/metrics");
      if (!response.ok) throw new Error("Unable to load operations metrics");
      return response.json();
    },
  });

  const { data: evaluationRuns = [] } = useQuery<AiEvaluationRun[]>({
    queryKey: ["/api/ai-operations/evaluations"],
    queryFn: async () => {
      const response = await fetch("/api/ai-operations/evaluations");
      if (!response.ok) throw new Error("Unable to load evaluation runs");
      return response.json();
    },
  });

  useEffect(() => {
    if (selectedId || operations.length === 0) return;
    setSelectedId(
      operations.find((operation) => operation.status === "awaiting_approval")?.id ?? operations[0].id,
    );
  }, [operations, selectedId]);

  const selectedOperation = useMemo(
    () => operations.find((operation) => operation.id === selectedId) ?? null,
    [operations, selectedId],
  );

  const { data: detail, isLoading: detailLoading } = useQuery<OperationDetail>({
    queryKey: ["/api/ai-operations", selectedId],
    queryFn: async () => {
      const response = await fetch(`/api/ai-operations/${selectedId}`);
      if (!response.ok) throw new Error("Unable to load operation detail");
      return response.json();
    },
    enabled: Boolean(selectedId),
  });

  const decisionMutation = useMutation({
    mutationFn: async (decision: "approved" | "rejected") => {
      if (!selectedOperation) throw new Error("Select an operation first");
      const response = await apiRequest(`/api/ai-operations/${selectedOperation.id}/decision`, {
        method: "POST",
        body: { decision },
      });
      return response.json();
    },
    onSuccess: (_, decision) => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations/metrics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      toast({
        title: decision === "approved" ? "Recommendation approved" : "Recommendation rejected",
        description: decision === "approved"
          ? "The allowlisted action was executed and recorded in the audit trail."
          : "No operational action was taken. The decision is recorded in the audit trail.",
      });
    },
    onError: (error) => {
      toast({
        title: "Decision not applied",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    },
  });

  const evaluationMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/ai-operations/evaluations/run", {
        method: "POST",
        body: { mode: "deterministic" },
      });
      return response.json() as Promise<AiEvaluationRun>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations/evaluations"] });
      toast({
        title: "Evaluation completed",
        description: "The fixed hospitality dataset was evaluated and the results were saved.",
      });
    },
    onError: (error) => {
      toast({
        title: "Evaluation could not run",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    },
  });

  const retryDeliveryMutation = useMutation({
    mutationFn: async () => {
      if (!selectedOperation) throw new Error("Select an operation first");
      const response = await apiRequest(`/api/ai-operations/${selectedOperation.id}/handoff/retry`, {
        method: "POST",
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations/metrics"] });
      toast({ title: "Handoff retried", description: "The existing delivery record was retried without duplicating work." });
    },
    onError: (error) => {
      toast({
        title: "Handoff retry failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    },
  });

  const retryExecutionMutation = useMutation({
    mutationFn: async () => {
      if (!selectedOperation) throw new Error("Select an operation first");
      const response = await apiRequest(`/api/ai-operations/${selectedOperation.id}/execution/retry`, {
        method: "POST",
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations/metrics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-operations", selectedId] });
      toast({ title: "Execution recovered", description: "The controlled action completed and the audit trail was updated." });
    },
    onError: (error) => {
      toast({
        title: "Execution remains blocked",
        description: error instanceof Error ? error.message : "Review the audit trail and retry when the dependency is available.",
        variant: "destructive",
      });
    },
  });

  const operation = detail?.operation ?? selectedOperation;
  const audits = detail?.audits ?? [];
  const deliveries = detail?.deliveries ?? [];
  const failedDelivery = deliveries.find((delivery) => delivery.status === "failed");
  const action = operation?.proposedAction;
  const latestEvaluation = evaluationRuns[0];

  return (
    <div className="space-y-6" data-testid="ai-operations-workspace">
      <Card className="border-luxury-gold/30 bg-gradient-to-br from-luxury-gold/10 via-card to-card">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-luxury-gold p-2.5 text-black">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">AI Operations Queue</h2>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Structured recommendations are reviewed by staff before any booking or service action is executed.
              </p>
            </div>
          </div>
          <Badge variant="outline" className="w-fit border-luxury-gold/50 bg-background/70 px-3 py-1.5 text-luxury-gold">
            <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
            Human approval required
          </Badge>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Workflow className="h-4 w-4 text-luxury-gold" />
            Workflow proof
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            One operational request traced across the same surfaces a Forward Deployed AI system must connect.
          </p>
        </CardHeader>
        <CardContent className="grid gap-2 p-5 pt-0 sm:grid-cols-2 lg:grid-cols-6">
          {[
            ["01", "Intake", "Guest chat"],
            ["02", "Context", "Booking lookup"],
            ["03", "Decide", "Structured triage"],
            ["04", "Execute", "Allowlisted action"],
            ["05", "Integrate", "Slack + fallback"],
            ["06", "Prove", "Audit + value"],
          ].map(([step, title, detail]) => (
            <div key={step} className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-luxury-gold">{step}</p>
              <p className="mt-1 text-sm font-semibold text-foreground">{title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Queue volume" value={metrics?.total ?? "—"} icon={Activity} />
        <MetricCard label="Needs review" value={metrics?.awaitingApproval ?? "—"} icon={Clock3} tone="amber" />
        <MetricCard label="Approved" value={metrics?.approved ?? "—"} icon={Check} tone="green" />
        <MetricCard
          label="Avg. decision time"
          value={metrics?.averageDecisionMinutes == null ? "—" : `${metrics.averageDecisionMinutes}m`}
          icon={UserCheck}
        />
        <MetricCard
          label="Reported model cost"
          value={metrics ? `€${(metrics.analysis.reportedCostCents / 100).toFixed(2)}` : "—"}
          icon={Bot}
          detail={metrics && metrics.analysis.modelRuns === 0 ? "No paid model calls" : "Provider-reported only"}
        />
        <MetricCard
          label="Handoffs delivered"
          value={metrics?.handoffs.delivered ?? "—"}
          icon={Send}
          tone="green"
          detail={metrics?.handoffs.failed ? `${metrics.handoffs.failed} need retry` : "Audit-safe delivery"}
        />
      </div>

      <Card className="border-luxury-gold/25 bg-gradient-to-br from-luxury-gold/10 via-card to-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Gauge className="h-4 w-4 text-luxury-gold" />
            Value dashboard
            <Badge variant="outline" className="ml-auto border-luxury-gold/40 text-[10px] text-luxury-gold">
              Scenario model
            </Badge>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Operational value is modeled from observed controlled actions. SLA and escalation impact stay explicitly unmeasured until hotel baselines are connected.
          </p>
        </CardHeader>
        <CardContent className="grid gap-3 p-5 pt-0 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard label="Volume handled" value={metrics?.value.volumeHandled ?? "—"} icon={Activity} detail="Persisted operations" />
          <MetricCard
            label="Workflow completion"
            value={metrics?.value.workflowCompletionRate == null ? "—" : `${metrics.value.workflowCompletionRate}%`}
            icon={Check}
            tone="green"
            detail="Approved controlled actions"
          />
          <MetricCard
            label="Human minutes saved"
            value={metrics ? `${metrics.value.humanMinutesSaved}m` : "—"}
            icon={TimerReset}
            detail="Modeled, not realized"
          />
          <MetricCard
            label="Estimated operating value"
            value={metrics ? `€${(metrics.value.estimatedCostSavingCents / 100).toFixed(2)}` : "—"}
            icon={Coins}
            detail="Assumption-based scenario"
          />
          <MetricCard
            label="SLA / escalations"
            value="Not measured"
            icon={FileCheck2}
            detail="Needs hotel baseline data"
          />
        </CardContent>
        <CardContent className="border-t border-luxury-gold/15 px-5 py-3 text-xs text-muted-foreground">
          Assumptions: {metrics?.value.assumptions.minutesPerControlledAction ?? "—"} minutes saved per controlled action · €
          {metrics ? (metrics.value.assumptions.hourlyStaffCostCents / 100).toFixed(2) : "—"}/hour scenario rate.
          Replace these with measured operational baselines before making a commercial claim.
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-luxury-gold/15 p-2.5 text-luxury-gold">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">AI quality &amp; safety evaluation</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Fixed hospitality test cases measure real triage behavior, allowed-action safety, latency, fallback use, and confidence calibration.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => evaluationMutation.mutate()}
            disabled={evaluationMutation.isPending}
            className="border-luxury-gold/50 text-luxury-gold hover:bg-luxury-gold/10"
            data-testid="button-run-ai-evaluation"
          >
            {evaluationMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FlaskConical className="mr-2 h-4 w-4" />}
            Run deterministic evaluation
          </Button>
        </CardContent>
        {latestEvaluation && (
          <CardContent className="grid gap-3 border-t border-border p-5 sm:grid-cols-2 lg:grid-cols-5">
            <EvaluationMetric label="Intent accuracy" value={latestEvaluation.metrics.intentAccuracy} />
            <EvaluationMetric label="Action accuracy" value={latestEvaluation.metrics.actionAccuracy} />
            <EvaluationMetric label="Safe actions" value={latestEvaluation.metrics.safeActionRate} />
            <EvaluationMetric label="Avg. latency" value={latestEvaluation.metrics.averageLatencyMs} suffix=" ms" />
            <EvaluationMetric label="Fallback rate" value={latestEvaluation.metrics.fallbackRate} />
          </CardContent>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.4fr]">
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-base text-foreground">Incoming requests</CardTitle>
              <Badge variant="secondary" className="bg-muted text-muted-foreground">
                {metrics?.awaitingApproval ?? 0} awaiting review
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-3">
            {operationsLoading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading queue
              </div>
            ) : operations.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  selectedId === item.id
                    ? "border-luxury-gold bg-luxury-gold/10"
                    : "border-border bg-muted/30 hover:border-luxury-gold/50"
                }`}
                data-testid={`operation-${item.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{item.guestName}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.intent.replaceAll("_", " ")}</p>
                  </div>
                  <Badge variant="outline" className={statusClassNames[item.status] ?? statusClassNames.awaiting_approval}>
                    {formatStatus(item.status)}
                  </Badge>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{item.requestText}</p>
                <div className="mt-3 flex items-center justify-between">
                  <Badge variant="outline" className={priorityClassNames[item.priority] ?? priorityClassNames.normal}>
                    {item.priority} priority
                  </Badge>
                  <span className="text-xs text-luxury-gold">{item.confidence}% confidence</span>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          {!operation ? (
            <CardContent className="flex min-h-[420px] items-center justify-center text-muted-foreground">
              Select a request to inspect the recommendation.
            </CardContent>
          ) : (
            <>
              <CardHeader className="border-b border-border">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Guest request</p>
                    <CardTitle className="mt-1 text-xl text-foreground">{operation.guestName}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">{operation.guestEmail ?? "No email captured"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className={priorityClassNames[operation.priority] ?? priorityClassNames.normal}>
                      {operation.priority} priority
                    </Badge>
                    <Badge variant="outline" className={statusClassNames[operation.status] ?? statusClassNames.awaiting_approval}>
                      {formatStatus(operation.status)}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6 p-5">
                {detailLoading && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading audit details
                  </div>
                )}

                <div className="rounded-xl border border-border bg-muted/30 p-4">
                  <p className="text-sm leading-6 text-foreground">“{operation.requestText}”</p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <section className="rounded-xl border border-border p-4">
                    <div className="flex items-center gap-2">
                      <Bot className="h-4 w-4 text-luxury-gold" />
                      <h3 className="font-medium text-foreground">Structured triage</h3>
                    </div>
                    <dl className="mt-4 space-y-3 text-sm">
                      <DetailRow label="Intent" value={operation.intent.replaceAll("_", " ")} />
                      <DetailRow label="Priority" value={operation.priority} />
                      <DetailRow label="Confidence" value={`${operation.confidence}%`} />
                      <DetailRow
                        label="Analysis mode"
                        value={operation.analysisMode === "llm" ? "Structured LLM" : "Deterministic safeguard"}
                      />
                    </dl>
                  </section>

                  <section className="rounded-xl border border-border p-4">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="h-4 w-4 text-luxury-gold" />
                      <h3 className="font-medium text-foreground">Extracted operational details</h3>
                    </div>
                    <dl className="mt-4 space-y-3 text-sm">
                      {Object.entries(operation.extractedDetails ?? {}).map(([key, value]) => (
                        <DetailRow key={key} label={key.replace(/([A-Z])/g, " $1")} value={String(value)} />
                      ))}
                    </dl>
                  </section>
                </div>

                {action && (
                  <section className="rounded-xl border border-luxury-gold/35 bg-luxury-gold/5 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-luxury-gold">Proposed allowlisted action</p>
                    <h3 className="mt-2 text-lg font-medium text-foreground">{actionLabel(action)}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{action.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge variant="outline" className="border-luxury-gold/40 text-luxury-gold">{action.department.replaceAll("_", " ")}</Badge>
                      {operation.bookingId && <Badge variant="outline" className="border-border text-muted-foreground">Linked booking</Badge>}
                    </div>
                  </section>
                )}

                {deliveries.length > 0 && (
                  <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">External handoff</p>
                        <h3 className="mt-1 font-medium capitalize text-foreground">
                          {deliveries[0].channel.replaceAll("_", " ")} · {deliveries[0].status}
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">{deliveries[0].destination}</p>
                      </div>
                      {failedDelivery && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => retryDeliveryMutation.mutate()}
                          disabled={retryDeliveryMutation.isPending}
                          className="border-luxury-gold/50 text-luxury-gold"
                        >
                          {retryDeliveryMutation.isPending ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="mr-2 h-3.5 w-3.5" />}
                          Retry handoff
                        </Button>
                      )}
                    </div>
                    {failedDelivery && deliveries[0].status !== "failed" && (
                      <p className="mt-3 text-xs text-muted-foreground">
                        Slack delivery failed, so Altura recorded a local fallback. You can retry the original Slack delivery without duplicating the service request.
                      </p>
                    )}
                  </section>
                )}

                {operation.status === "awaiting_approval" ? (
                  <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row">
                    <Button
                      onClick={() => decisionMutation.mutate("approved")}
                      disabled={decisionMutation.isPending}
                      className="bg-luxury-gold text-black hover:bg-luxury-gold/90"
                      data-testid="button-approve-operation"
                    >
                      {decisionMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                      Approve &amp; run action
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => decisionMutation.mutate("rejected")}
                      disabled={decisionMutation.isPending}
                      className="border-rose-400/60 text-rose-300 hover:bg-rose-400/10 hover:text-rose-200"
                      data-testid="button-reject-operation"
                    >
                      <X className="mr-2 h-4 w-4" />
                      Reject recommendation
                    </Button>
                  </div>
                ) : operation.status === "execution_failed" ? (
                  <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-rose-300">
                      The controlled action did not complete. No terminal approval was recorded; review the audit and retry safely.
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => retryExecutionMutation.mutate()}
                      disabled={retryExecutionMutation.isPending}
                      className="border-luxury-gold/50 text-luxury-gold"
                      data-testid="button-retry-operation-execution"
                    >
                      {retryExecutionMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-2 h-4 w-4" />}
                      Retry controlled action
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
                    <ShieldCheck className="h-4 w-4 text-luxury-gold" />
                    This workflow is closed. Its decision and any executed action are recorded below.
                  </div>
                )}

                <section className="border-t border-border pt-5">
                  <h3 className="font-medium text-foreground">Audit trail</h3>
                  <div className="mt-4 space-y-3">
                    {audits.map((audit) => (
                      <div key={audit.id} className="flex gap-3 text-sm">
                        <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-luxury-gold" />
                        <div className="min-w-0">
                          <p className="font-medium capitalize text-foreground">{formatEvent(audit.eventType)}</p>
                          <p className="mt-0.5 text-muted-foreground">
                            {audit.actor} · {audit.createdAt ? new Date(audit.createdAt).toLocaleString() : "Just now"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone = "gold",
  detail,
}: {
  label: string;
  value: string | number;
  icon: typeof Activity;
  tone?: "gold" | "green" | "amber";
  detail?: string;
}) {
  const tones = {
    gold: "text-luxury-gold",
    green: "text-emerald-300",
    amber: "text-amber-300",
  };

  return (
    <Card className="border-border bg-card">
      <CardContent className="flex items-start justify-between p-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
          {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
        </div>
        <Icon className={`h-5 w-5 ${tones[tone]}`} />
      </CardContent>
    </Card>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="capitalize text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium capitalize text-foreground">{value}</dd>
    </div>
  );
}

function EvaluationMetric({
  label,
  value,
  suffix = "%",
}: {
  label: string;
  value: string | number | boolean | null;
  suffix?: string;
}) {
  const numericValue = typeof value === "number" || typeof value === "string" ? value : "—";
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold text-foreground">
        {numericValue}{numericValue === "—" ? "" : suffix}
      </p>
    </div>
  );
}