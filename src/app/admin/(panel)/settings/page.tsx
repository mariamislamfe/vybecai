import { AdminPasswordForm, ContactForm, FaqForm, LaunchForm, PixelsForm, StoreSettingsForm } from "@/components/admin/SettingsForms";
import { Card, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { dateToCairoLocal, getSetting, getUpcomingLaunch } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const u = await requireAdmin();
  if (u.role !== "OWNER") {
    return (
      <>
        <PageHead title="Password" sub={u.email} />
        <Card><AdminPasswordForm /></Card>
      </>
    );
  }
  const [store, pixels, launch, upcoming, contact, faq] = await Promise.all([getSetting("store"), getSetting("pixels"), getSetting("launch"), getUpcomingLaunch(), getSetting("contact"), getSetting("faq")]);
  return (
    <>
      <PageHead title="Settings" />
      <div className="grid grid-cols-1 max-w-4xl gap-4">
        <Card title="Store"><StoreSettingsForm {...store} /></Card>
        <Card title="Phone numbers & socials"><ContactForm {...contact} /></Card>
        <Card title="FAQ"><FaqForm items={faq.items} /></Card>
        <Card title="Countdown"><LaunchForm at={dateToCairoLocal(launch.at)} label={launch.label} live={!!upcoming} /></Card>
        <Card title="Tracking pixels"><PixelsForm {...pixels} /></Card>
        <Card title="Your password"><p className="mb-4 text-sm text-muted" dir="ltr">{u.email}</p><AdminPasswordForm /></Card>
      </div>
    </>
  );
}
