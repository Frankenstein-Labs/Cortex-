import { SettingsSection } from "@/components/dashboard/settings/settings-section";
import NotificationsForm from "@/components/dashboard/settings/notifications-form";

export default function NotificationSettingsPage() {
  return (
    <SettingsSection
      title="Notifications"
      description="Choose which dashboard alerts you want to receive."
    >
      <NotificationsForm />
      <p className="text-xs text-muted-foreground">
        Preferences are stored in this browser until email/Slack notification
        delivery is connected in the backend.
      </p>
    </SettingsSection>
  );
}
