"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { AlertCircle, RotateCcw, X } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import type { ToolCategory, ToolCondition } from "@convex/lib/domain";
import { getErrorMessage } from "@/lib/format";
import { AdminTab } from "./admin-tab";
import { BorrowRequestModal } from "./borrow-modal";
import { CatalogTab } from "./catalog-tab";
import { IncomingRequestsTab, MyRequestsTab } from "./loans-tab";
import { MyListingsTab } from "./my-listings-tab";
import { ToolFormModal, type ToolFormValues } from "./tool-form-modal";
import {
  WorkspaceHeader,
  type TabId,
  type WorkspaceTabItem,
} from "./workspace-header";

export function AuthenticatedWorkspace() {
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const syncCurrentUser = useMutation(api.users.syncCurrentUser);
  const currentUser = useQuery(
    api.users.getCurrentUser,
    isAuthenticated ? {} : "skip"
  );

  const [activeTab, setActiveTab] = useState<TabId>("browse");
  const [selectedCategory, setSelectedCategory] = useState<
    ToolCategory | "all"
  >("all");
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTool, setEditingTool] = useState<{
    _id: Id<"tools">;
    name: string;
    category: ToolCategory;
    condition: ToolCondition;
    shortDescription: string;
  } | null>(null);
  const [borrowingTool, setBorrowingTool] = useState<{
    _id: Id<"tools">;
    name: string;
    bookedRanges: Array<{ startDate: string; endDate: string }>;
  } | null>(null);

  const handleSyncUser = useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    setSyncing(true);
    setSyncError(null);
    try {
      await syncCurrentUser();
    } catch (err) {
      const msg = getErrorMessage(err, "Unable to sync user profile.");
      setSyncError(msg);
      setBannerError(msg);
    } finally {
      setSyncing(false);
    }
  }, [isAuthenticated, syncCurrentUser]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    void handleSyncUser();
  }, [isAuthenticated, handleSyncUser]);

  const allTools = useQuery(
    api.tools.listAuthenticated,
    isAuthenticated && currentUser
      ? {
          category: selectedCategory === "all" ? undefined : selectedCategory,
        }
      : "skip"
  );
  const myListings = useQuery(
    api.tools.listMine,
    isAuthenticated && currentUser ? {} : "skip"
  );
  const myRequests = useQuery(
    api.loans.listMyRequests,
    isAuthenticated && currentUser ? {} : "skip"
  );
  const incomingRequests = useQuery(
    api.loans.listIncomingRequests,
    isAuthenticated && currentUser ? {} : "skip"
  );
  const adminLoans = useQuery(
    api.loans.listAllForAdmin,
    isAuthenticated && currentUser?.role === "admin" ? {} : "skip"
  );
  const adminUsers = useQuery(
    api.users.listUsersForAdmin,
    isAuthenticated && currentUser?.role === "admin" ? {} : "skip"
  );

  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);
  const removeTool = useMutation(api.tools.remove);
  const requestBorrow = useMutation(api.loans.requestBorrow);
  const approveRequest = useMutation(api.loans.approveRequest);
  const declineRequest = useMutation(api.loans.declineRequest);
  const markReturned = useMutation(api.loans.markReturned);
  const cancelRequest = useMutation(api.loans.cancelRequest);
  const setTrustedLender = useMutation(api.users.setTrustedLender);

  async function runAction(fn: () => Promise<unknown>) {
    setBannerError(null);
    try {
      await fn();
    } catch (err) {
      setBannerError(getErrorMessage(err));
    }
  }

  const pendingIncomingCount =
    incomingRequests?.filter((l) => l.status === "pending").length ?? 0;

  if (isAuthLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
        Connecting your session...
      </div>
    );
  }

  if (currentUser === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
        Syncing your LendLoop workspace...
      </div>
    );
  }

  if (currentUser === null) {
    if (syncError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-lg border border-rose-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-rose-700">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <h1 className="text-base font-semibold text-zinc-900">
                Profile Sync Failed
              </h1>
            </div>
            <p className="mt-2 text-sm text-stone-600">{syncError}</p>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncUser()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              {syncing ? "Retrying..." : "Retry"}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
        Initializing member profile...
      </div>
    );
  }

  const tabs: WorkspaceTabItem[] = [
    { id: "browse", label: "All Tools", count: allTools?.length },
    { id: "my-listings", label: "My Listings", count: myListings?.length },
    { id: "my-requests", label: "My Requests", count: myRequests?.length },
    {
      id: "incoming",
      label: "Incoming Requests",
      count: pendingIncomingCount > 0 ? pendingIncomingCount : undefined,
    },
    ...(currentUser.role === "admin"
      ? [{ id: "admin" as const, label: "Admin" }]
      : []),
  ];

  const effectiveTab: TabId =
    activeTab === "admin" && currentUser.role !== "admin"
      ? "browse"
      : activeTab;

  return (
    <div className="min-h-screen flex flex-col">
      <WorkspaceHeader
        role={currentUser.role}
        isTrustedLender={currentUser.isTrustedLender}
        tabs={tabs}
        activeTab={effectiveTab}
        onSelectTab={setActiveTab}
        onOpenCreate={() => setCreateOpen(true)}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        {bannerError && (
          <div className="mb-6 flex items-center justify-between rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="rounded p-1 hover:bg-rose-100"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {effectiveTab === "browse" && (
          <CatalogTab
            tools={allTools}
            selectedCategory={selectedCategory}
            currentUserRole={currentUser.role}
            onSelectCategory={setSelectedCategory}
            onRequestBorrow={setBorrowingTool}
            onAdminRemoveTool={(toolId) =>
              runAction(() => removeTool({ toolId }))
            }
          />
        )}

        {effectiveTab === "my-listings" && (
          <MyListingsTab
            listings={myListings}
            currentUserRole={currentUser.role}
            onOpenCreate={() => setCreateOpen(true)}
            onEditTool={setEditingTool}
            onDeleteTool={(toolId) => runAction(() => removeTool({ toolId }))}
          />
        )}

        {effectiveTab === "my-requests" && (
          <MyRequestsTab
            requests={myRequests}
            onCancelRequest={(loanId) =>
              runAction(() => cancelRequest({ loanId }))
            }
          />
        )}

        {effectiveTab === "incoming" && (
          <IncomingRequestsTab
            requests={incomingRequests}
            onApprove={(loanId) => runAction(() => approveRequest({ loanId }))}
            onDecline={(loanId) => runAction(() => declineRequest({ loanId }))}
            onMarkReturned={(loanId) =>
              runAction(() => markReturned({ loanId }))
            }
          />
        )}

        {effectiveTab === "admin" && currentUser.role === "admin" && (
          <AdminTab
            users={adminUsers}
            loans={adminLoans}
            onToggleTrustedLender={(userId, isTrustedLender) =>
              runAction(() => setTrustedLender({ userId, isTrustedLender }))
            }
          />
        )}
      </main>

      {createOpen && (
        <ToolFormModal
          mode="create"
          onClose={() => setCreateOpen(false)}
          onSubmit={async (values: ToolFormValues) => {
            await createTool(values);
          }}
        />
      )}

      {editingTool && (
        <ToolFormModal
          mode="edit"
          initialValues={editingTool}
          onClose={() => setEditingTool(null)}
          onSubmit={async (values: ToolFormValues) => {
            await updateTool({ toolId: editingTool._id, ...values });
          }}
        />
      )}

      {borrowingTool && (
        <BorrowRequestModal
          toolName={borrowingTool.name}
          bookedRanges={borrowingTool.bookedRanges}
          onClose={() => setBorrowingTool(null)}
          onSubmit={async ({ startDate, endDate }) => {
            await requestBorrow({
              toolId: borrowingTool._id,
              startDate,
              endDate,
            });
            setActiveTab("my-requests");
          }}
        />
      )}
    </div>
  );
}
