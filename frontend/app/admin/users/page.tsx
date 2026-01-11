"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Plus,
  X,
  Edit3,
  Trash2,
  Power,
  PowerOff,
  Shield,
  User,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import ProtectedRoute from "@/app/components/ProtectedRoute";

interface UserType {
  id: number;
  email: string;
  nickname: string;
  role: "user" | "admin";
  is_active: boolean;
  expired_date: string | null;
  created_at: string;
  updated_at: string;
  report_update_enabled: boolean;
  report_update_quota: number;
  report_update_used: number;
}

interface UserFormData {
  email: string;
  nickname: string;
  password: string;
  role: "user" | "admin";
  expired_date: string;
  report_update_enabled: boolean;
  report_update_quota: number;
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.03 }
  }
};

const item = {
  hidden: { y: 10, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);

  const [formData, setFormData] = useState<UserFormData>({
    email: "",
    nickname: "",
    password: "",
    role: "user",
    expired_date: "",
    report_update_enabled: false,
    report_update_quota: 0,
  });

  const [newPassword, setNewPassword] = useState("");

  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/users", { credentials: "include" });
      if (!response.ok) throw new Error("사용자 목록 조회 실패");
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const payload = {
        ...formData,
        expired_date: formData.expired_date ? formData.expired_date + ":00" : null,
      };

      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "사용자 생성 실패");
      }

      await fetchUsers();
      setShowCreateModal(false);
      setFormData({
        email: "",
        nickname: "",
        password: "",
        role: "user",
        expired_date: "",
        report_update_enabled: false,
        report_update_quota: 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setError("");

    try {
      const updateData: any = {
        nickname: editingUser.nickname,
        role: editingUser.role,
        is_active: editingUser.is_active,
        expired_date: editingUser.expired_date
          ? (editingUser.expired_date.includes("T")
              ? editingUser.expired_date + ":00"
              : editingUser.expired_date)
          : null,
        report_update_enabled: editingUser.report_update_enabled,
        report_update_quota: editingUser.report_update_quota,
      };

      if (newPassword) updateData.password = newPassword;

      const response = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "사용자 수정 실패");
      }

      await fetchUsers();
      setShowEditModal(false);
      setEditingUser(null);
      setNewPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!confirm("정말로 이 사용자를 삭제하시겠습니까?")) return;

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "사용자 삭제 실패");
      }

      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
    }
  };

  const handleToggleActive = async (user: UserType) => {
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ is_active: !user.is_active }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "사용자 상태 변경 실패");
      }

      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-3"
      >
        {/* Header */}
        <motion.div variants={item} className="terminal-card">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-primary">사용자 관리</h1>
              <p className="text-xs text-muted-foreground mt-1">사용자 계정 관리</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <Plus className="w-3.5 h-3.5" /> 사용자 추가
            </button>
          </div>
        </motion.div>

        {/* Error */}
        {error && (
          <motion.div variants={item} className="p-3 bg-signal-sell/10 border border-signal-sell/30 text-signal-sell text-sm">
            {error}
          </motion.div>
        )}

        {/* Users Table */}
        <motion.div variants={item} className="terminal-card">
          <div className="terminal-header flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-primary" />
            <span>사용자 목록</span>
            <span className="ml-auto text-[9px] opacity-60">{users.length}명</span>
          </div>

          {/* Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-2 px-3 py-2 border-b border-border text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <div className="col-span-3">이메일</div>
            <div className="col-span-2">닉네임</div>
            <div className="col-span-1">역할</div>
            <div className="col-span-1">상태</div>
            <div className="col-span-2">리포트 할당</div>
            <div className="col-span-2">유효기간</div>
            <div className="col-span-1 text-right">액션</div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-border">
            {users.map((user, i) => (
              <motion.div
                key={user.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.02 }}
                className={cn(
                  "p-3 transition-colors",
                  user.is_active ? "hover:bg-secondary/30" : "opacity-50"
                )}
              >
                {/* Desktop */}
                <div className="hidden md:grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-3">
                    <span className="text-sm font-mono text-foreground">{user.email}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-sm text-foreground">{user.nickname}</span>
                  </div>
                  <div className="col-span-1">
                    <span className={cn(
                      "text-[10px] px-1.5 py-0.5 font-bold",
                      user.role === "admin"
                        ? "bg-model-a/20 text-model-a"
                        : "bg-secondary text-muted-foreground"
                    )}>
                      {user.role === "admin" ? "ADMIN" : "USER"}
                    </span>
                  </div>
                  <div className="col-span-1">
                    <span className={cn(
                      "text-[10px] px-1.5 py-0.5 font-bold",
                      user.is_active
                        ? "bg-signal-buy/20 text-signal-buy"
                        : "bg-signal-sell/20 text-signal-sell"
                    )}>
                      {user.is_active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>
                  <div className="col-span-2 text-xs font-mono">
                    {user.role === "admin" ? (
                      <span className="text-model-a">무제한</span>
                    ) : user.report_update_enabled ? (
                      <span className={user.report_update_used >= user.report_update_quota ? "text-signal-sell" : "text-signal-buy"}>
                        {user.report_update_used}/{user.report_update_quota}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </div>
                  <div className="col-span-2 text-xs font-mono">
                    {user.expired_date ? (
                      <span className={new Date(user.expired_date) < new Date() ? "text-signal-sell" : "text-foreground"}>
                        {format(new Date(user.expired_date), "yyyy.MM.dd")}
                      </span>
                    ) : (
                      <span className="text-model-a">무제한</span>
                    )}
                  </div>
                  <div className="col-span-1 flex items-center justify-end gap-1">
                    <button
                      onClick={() => { setEditingUser(user); setShowEditModal(true); }}
                      className="w-7 h-7 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleToggleActive(user)}
                      className={cn(
                        "w-7 h-7 flex items-center justify-center transition-colors",
                        user.is_active
                          ? "text-signal-buy/60 hover:text-signal-buy hover:bg-signal-buy/10"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                      )}
                    >
                      {user.is_active ? <Power className="w-4 h-4" /> : <PowerOff className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="w-7 h-7 flex items-center justify-center text-signal-sell/60 hover:text-signal-sell hover:bg-signal-sell/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Mobile */}
                <div className="md:hidden space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">{user.nickname}</p>
                      <p className="text-xs font-mono text-muted-foreground">{user.email}</p>
                    </div>
                    <div className="flex gap-1">
                      <span className={cn(
                        "text-[9px] px-1 py-0.5 font-bold",
                        user.role === "admin" ? "bg-model-a/20 text-model-a" : "bg-secondary text-muted-foreground"
                      )}>
                        {user.role === "admin" ? "ADMIN" : "USER"}
                      </span>
                      <span className={cn(
                        "text-[9px] px-1 py-0.5 font-bold",
                        user.is_active ? "bg-signal-buy/20 text-signal-buy" : "bg-signal-sell/20 text-signal-sell"
                      )}>
                        {user.is_active ? "ON" : "OFF"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] text-muted-foreground">
                      유효: {user.expired_date ? format(new Date(user.expired_date), "yyyy.MM.dd") : "무제한"}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => { setEditingUser(user); setShowEditModal(true); }}
                        className="px-2 py-1 text-[10px] bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
                      >
                        수정
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="px-2 py-1 text-[10px] bg-signal-sell/10 text-signal-sell hover:bg-signal-sell/20 transition-colors"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Create Modal */}
        <AnimatePresence>
          {showCreateModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="terminal-card w-full max-w-md max-h-[90vh] overflow-y-auto"
              >
                <div className="terminal-header flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Plus className="w-3.5 h-3.5 text-primary" /> 사용자 추가
                  </span>
                  <button onClick={() => setShowCreateModal(false)} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleCreateUser} className="p-4 space-y-4">
                  <div className="space-y-1">
                    <label className="data-label">이메일</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">닉네임</label>
                    <input
                      type="text"
                      required
                      value={formData.nickname}
                      onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">비밀번호 (8자 이상)</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">역할</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as "user" | "admin" })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    >
                      <option value="user">사용자</option>
                      <option value="admin">관리자</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">유효기간 (선택)</label>
                    <input
                      type="datetime-local"
                      value={formData.expired_date || ""}
                      onChange={(e) => setFormData({ ...formData, expired_date: e.target.value })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  {formData.role === "user" && (
                    <>
                      <div className="pt-2 border-t border-border">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.report_update_enabled}
                            onChange={(e) => setFormData({ ...formData, report_update_enabled: e.target.checked })}
                            className="w-4 h-4"
                          />
                          <span className="text-sm">리포트 업데이트 권한</span>
                        </label>
                      </div>
                      {formData.report_update_enabled && (
                        <div className="space-y-1">
                          <label className="data-label">할당 횟수</label>
                          <input
                            type="number"
                            min="0"
                            value={formData.report_update_quota}
                            onChange={(e) => setFormData({ ...formData, report_update_quota: parseInt(e.target.value) || 0 })}
                            className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
                          />
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="flex-1 py-2 text-xs font-bold uppercase bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 text-xs font-bold uppercase bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      생성
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Edit Modal */}
        <AnimatePresence>
          {showEditModal && editingUser && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="terminal-card w-full max-w-md max-h-[90vh] overflow-y-auto"
              >
                <div className="terminal-header flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Edit3 className="w-3.5 h-3.5 text-primary" /> 사용자 수정
                  </span>
                  <button onClick={() => { setShowEditModal(false); setEditingUser(null); }} className="text-muted-foreground hover:text-foreground">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleUpdateUser} className="p-4 space-y-4">
                  <div className="space-y-1">
                    <label className="data-label">이메일 (변경 불가)</label>
                    <input
                      type="email"
                      disabled
                      value={editingUser.email}
                      className="w-full px-3 py-2 bg-secondary/30 border border-border text-sm text-muted-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">닉네임</label>
                    <input
                      type="text"
                      required
                      value={editingUser.nickname}
                      onChange={(e) => setEditingUser({ ...editingUser, nickname: e.target.value })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">새 비밀번호 (선택, 8자 이상)</label>
                    <input
                      type="password"
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="변경하지 않으려면 비워두세요"
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">역할</label>
                    <select
                      value={editingUser.role}
                      onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as "user" | "admin" })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    >
                      <option value="user">사용자</option>
                      <option value="admin">관리자</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="data-label">유효기간</label>
                    <input
                      type="datetime-local"
                      value={editingUser.expired_date ? editingUser.expired_date.slice(0, 16) : ""}
                      onChange={(e) => setEditingUser({ ...editingUser, expired_date: e.target.value || null })}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  {editingUser.role === "user" && (
                    <>
                      <div className="pt-2 border-t border-border">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingUser.report_update_enabled}
                            onChange={(e) => setEditingUser({ ...editingUser, report_update_enabled: e.target.checked })}
                            className="w-4 h-4"
                          />
                          <span className="text-sm">리포트 업데이트 권한</span>
                        </label>
                      </div>
                      {editingUser.report_update_enabled && (
                        <div className="space-y-1">
                          <label className="data-label">할당 횟수</label>
                          <input
                            type="number"
                            min="0"
                            value={editingUser.report_update_quota}
                            onChange={(e) => setEditingUser({ ...editingUser, report_update_quota: parseInt(e.target.value) || 0 })}
                            className="w-full px-3 py-2 bg-secondary/50 border border-border text-sm font-mono outline-none focus:border-primary transition-colors"
                          />
                          <p className="text-[10px] text-muted-foreground">
                            사용: {editingUser.report_update_used} / 할당: {editingUser.report_update_quota}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => { setShowEditModal(false); setEditingUser(null); }}
                      className="flex-1 py-2 text-xs font-bold uppercase bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2 text-xs font-bold uppercase bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      수정
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </ProtectedRoute>
  );
}
