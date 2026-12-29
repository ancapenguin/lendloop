"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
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
import { buttonPrimary, buttonQuietSmall, container } from "./ui";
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
      <div className="flex min-h-screen items-center justify-center bg-white text-[15px] text-[#6B6E76]">
        Signing you in...
      </div>
    );
  }

  if (currentUser === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-[15px] text-[#6B6E76]">
        Loading your account...
      </div>
    );
  }

  if (currentUser === null) {
    if (syncError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-white px-5 py-16">
          <div className="w-full max-w-md">
            <h1 className="text-2xl font-medium tracking-[-0.01em] text-[#121317]">
              Could not load your account
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#45474D]">
              {syncError}
            </p>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncUser()}
              className={`mt-8 ${buttonPrimary}`}
            >
              {syncing ? "Retrying..." : "Retry"}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-[15px] text-[#6B6E76]">
        Setting up your account...
      </div>
    );
  }

  const tabs: WorkspaceTabItem[] = [
    { id: "browse", label: "Tools", count: allTools?.length },
    { id: "my-listings", label: "My tools", count: myListings?.length },
    { id: "my-requests", label: "My loans", count: myRequests?.length },
    {
      id: "incoming",
      label: "Requests",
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
    <div className="flex min-h-screen flex-col bg-white text-[#121317]">
      <WorkspaceHeader
        role={currentUser.role}
        isTrustedLender={currentUser.isTrustedLender}
        tabs={tabs}
        activeTab={effectiveTab}
        onSelectTab={setActiveTab}
        onOpenCreate={() => setCreateOpen(true)}
      />

      <main className={`${container} flex-1 py-10 sm:py-14`}>
        {bannerError && (
          <div className="mb-8 flex items-center justify-between gap-4 rounded-lg bg-[#FEF3F2] px-4 py-2 text-sm text-[#B42318]">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className={buttonQuietSmall}
              aria-label="Dismiss error"
            >
              Dismiss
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
