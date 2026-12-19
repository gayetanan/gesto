"use client";
import {
  Table as STable,
  TableHeader as THead,
  TableBody as TBody,
  TableRow as TR,
  TableHead as TH,
  TableCell as TD,
} from "@/components/shadcn/table";
import { useState } from "react";
import { useTranslator } from "@/i18n/provider";
import {
  addMember,
  updateMember,
  saveRole,
  deleteRole,
  resetMember2fa,
  setTwofaPolicy,
} from "@/actions/members";
import {
  useRun,
  form,
  Modal,
  ErrorText,
  Badge,
  Table,
  Select,
} from "@/components/ui";
type D = Awaited<ReturnType<typeof import("@/actions/members").membersData>>;

/** Entèfas manm ak wòl: ajoute, modifye, pèmisyon, politik 2FA. */
export default function Client({ d: data }: { d: D }) {
  const { translator: t } = useTranslator();
  const [invite, setInvite] = useState<{
    link: string;
    emailed: boolean;
  } | null>(null);
  const { pending, err, setErr, run } = useRun();
  const [add, setAdd] = useState(false);
  const [role, setRole] = useState<null | {
    id?: string;
    name: string;
    perms: Set<string>;
    system: boolean;
  }>(null);
  const roleOpts = data.roles.map((role) => ({ id: role.id, name: role.name }));
  const toggle = (code: string) =>
    setRole((role) => {
      if (!role) return role;
      const permissions = new Set(role.perms);
      permissions.has(code) ? permissions.delete(code) : permissions.add(code);
      return { ...role, perms: permissions };
    });
  return (
    <main className="space-y-5 p-4 md:p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{t("t_members")}</h1>
        {data.flags.create && (
          <button
            className="btn ml-auto"
            onClick={() => {
              setErr("");
              setAdd(true);
            }}
          >
            + {t("addMember")}
          </button>
        )}
      </div>
      <ErrorText e={err} />
      {data.canPolicy && (
        <label className="flex items-center gap-2 text-sm">
          {t("require2fa")}
          <select
            className="input w-48"
            defaultValue={data.twofaPolicy}
            disabled={pending}
            onChange={(event) => run(() => setTwofaPolicy(event.target.value))}
          >
            <option value="off">{t("policyOff")}</option>
            <option value="admin">{t("policyAdmins")}</option>
            <option value="all">{t("policyEveryone")}</option>
          </select>
        </label>
      )}
      <h2 className="font-semibold">{t("members")}</h2>
      <Table
        empty={t("none")}
        head={[
          t("fullName"),
          t("email"),
          t("role"),
          t("branch"),
          t("status"),
          "2FA",
        ]}
        rows={data.members.map((memberValue) => [
          memberValue.name,
          memberValue.email,
          <select
            key="r"
            className="input w-44"
            // Pa ka chanje pwòp wòl ou (sèvè a refize l tou): evite yon erè initil.
            disabled={
              !data.flags.update || pending || memberValue.userId === data.self
            }
            defaultValue={memberValue.roleId}
            onChange={(event) =>
              run(() =>
                updateMember({
                  memberId: memberValue.id,
                  roleId: event.target.value,
                  branchId: memberValue.branchId || undefined,
                  active: memberValue.active,
                }),
              )
            }
          >
            {roleOpts.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>,
          <select
            key="b"
            className="input w-40"
            disabled={!data.flags.update || pending}
            defaultValue={memberValue.branchId}
            onChange={(event) =>
              run(() =>
                updateMember({
                  memberId: memberValue.id,
                  roleId: memberValue.roleId,
                  branchId: event.target.value || undefined,
                  active: memberValue.active,
                }),
              )
            }
          >
            <option value="">{t("allBranches")}</option>
            {data.branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>,
          <button
            key="s"
            disabled={
              !data.flags.update || pending || memberValue.userId === data.self
            }
            onClick={() =>
              run(() =>
                updateMember({
                  memberId: memberValue.id,
                  roleId: memberValue.roleId,
                  branchId: memberValue.branchId || undefined,
                  active: !memberValue.active,
                }),
              )
            }
          >
            <Badge tone={memberValue.active ? "ok" : "bad"}>
              {memberValue.active ? t("active") : "OFF"}
            </Badge>
          </button>,
          memberValue.twofa ? (
            data.flags.update ? (
              <button
                key="2"
                className="underline"
                disabled={pending}
                onClick={() => run(() => resetMember2fa(memberValue.id))}
              >
                🔒 {t("reset2fa")}
              </button>
            ) : (
              "🔒"
            )
          ) : (
            "–"
          ),
        ])}
      />
      <div className="flex items-center gap-3">
        <h2 className="font-semibold">{t("roles")}</h2>
        {data.flags.roleCreate && (
          <button
            className="rounded-md border border-border px-3 py-1 text-sm"
            onClick={() => {
              setErr("");
              setRole({ name: "", perms: new Set(), system: false });
            }}
          >
            + {t("newRole")}
          </button>
        )}
      </div>
      <Table
        empty={t("none")}
        head={[t("role"), t("members"), "#", ""]}
        rows={data.roles.map((role) => [
          role.name + (role.system ? ` (${t("system")})` : ""),
          role.members,
          role.perms.length,
          <span key="a" className="space-x-3">
            {!role.system && data.flags.roleUpdate && (
              <button
                className="underline"
                onClick={() => {
                  setErr("");
                  setRole({
                    id: role.id,
                    name: role.name,
                    perms: new Set(role.perms),
                    system: false,
                  });
                }}
              >
                {t("edit")}
              </button>
            )}
            {!role.system && data.flags.roleDelete && role.members === 0 && (
              <button
                className="underline"
                disabled={pending}
                onClick={() => run(() => deleteRole(role.id))}
              >
                {t("delete")}
              </button>
            )}
          </span>,
        ])}
      />
      {add && (
        <Modal title={t("addMember")} onClose={() => setAdd(false)}>
          <form
            className="space-y-2"
            onSubmit={(event) => {
              const values = form(event);
              run(
                () => addMember(values),
                (invite) => {
                  setAdd(false);
                  if (invite.link) setInvite(invite);
                },
              );
            }}
          >
            <input
              name="name"
              required
              className="input"
              placeholder={t("fullName")}
            />
            <input
              name="email"
              type="email"
              required
              className="input"
              placeholder={t("email")}
            />
            <input
              name="password"
              type="password"
              minLength={8}
              className="input"
              placeholder={t("tempPassword")}
            />
            <p className="text-xs text-sub">{t("inviteHint")}</p>
            <Select
              name="roleId"
              required
              items={roleOpts}
              placeholder={t("role")}
            />
            <select name="branchId" className="input">
              <option value="">{t("allBranches")}</option>
              {data.branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
            <ErrorText e={err} />
            <button className="btn w-full" disabled={pending}>
              {t("save")}
            </button>
          </form>
        </Modal>
      )}
      {invite && (
        <Modal title={t("addMember")} onClose={() => setInvite(null)}>
          <div className="space-y-2 text-sm">
            <p>{t("inviteLink")}</p>
            <input
              readOnly
              className="input"
              value={invite.link}
              onFocus={(event) => event.currentTarget.select()}
            />
            {invite.emailed && (
              <p className="text-green-700">{t("emailSent")}</p>
            )}
            <button
              className="btn"
              onClick={() => navigator.clipboard?.writeText(invite.link)}
            >
              {t("copy")}
            </button>
          </div>
        </Modal>
      )}
      {role && (
        <Modal
          title={role.id ? t("edit") : t("newRole")}
          onClose={() => setRole(null)}
        >
          <div className="space-y-3">
            <input
              className="input"
              placeholder={t("roleName")}
              value={role.name}
              onChange={(event) =>
                setRole({ ...role, name: event.target.value })
              }
            />
            <div className="max-h-80 overflow-auto">
              <STable className="w-full text-xs">
                <THead>
                  <TR>
                    <TH className="p-1 text-left"></TH>
                    {data.actions.map((action) => (
                      <TH key={action} className="p-1">
                        {action}
                      </TH>
                    ))}
                  </TR>
                </THead>
                <TBody>
                  {data.modules.map((module) => (
                    <TR key={module} className="border-t border-border">
                      <TD className="p-1">{module}</TD>
                      {data.actions.map((action) => (
                        <TD key={action} className="p-1 text-center">
                          <input
                            type="checkbox"
                            checked={role.perms.has(`${module}:${action}`)}
                            onChange={() => toggle(`${module}:${action}`)}
                          />
                        </TD>
                      ))}
                    </TR>
                  ))}
                </TBody>
              </STable>
            </div>
            <ErrorText e={err} />
            <button
              className="btn w-full"
              disabled={pending}
              onClick={() =>
                run(
                  () =>
                    saveRole({
                      roleId: role.id,
                      name: role.name,
                      perms: [...role.perms],
                    }),
                  () => setRole(null),
                )
              }
            >
              {t("save")}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
