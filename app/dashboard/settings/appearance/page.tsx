import { SettingsSection } from "@/components/dashboard/settings/settings-section";
import AppearanceForm from "@/components/dashboard/settings/appearance-form";

export default function AppearanceSettingsPage() {
  return (
    <SettingsSection
      title="Appearance"
      description="Customize how the Cortex dashboard looks on this device. Your preference stays out of the top bar."
    >
      <AppearanceForm />
    </SettingsSection>
  );
}
