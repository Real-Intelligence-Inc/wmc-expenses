import { useState } from "react";
import { ExternalLink, FolderOpen, Globe } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const SettingsPage = () => {
  const [driveFolder, setDriveFolder] = useState("");
  const [sfEndpoint, setSfEndpoint] = useState("");
  const [apiKey, setApiKey] = useState("");

  const handleSave = () => {
    localStorage.setItem("expenseApp_driveFolder", driveFolder);
    localStorage.setItem("expenseApp_sfEndpoint", sfEndpoint);
    localStorage.setItem("expenseApp_apiKey", apiKey);
    toast.success("Settings saved");
  };

  // Load on mount
  useState(() => {
    setDriveFolder(localStorage.getItem("expenseApp_driveFolder") || "");
    setSfEndpoint(localStorage.getItem("expenseApp_sfEndpoint") || "");
    setApiKey(localStorage.getItem("expenseApp_apiKey") || "");
  });

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto space-y-4">
      <h1 className="text-2xl font-display font-bold text-foreground">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FolderOpen className="h-5 w-5 text-primary" />
            Google Drive
          </CardTitle>
          <CardDescription>Pre-configured folder link for receipt storage</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="driveFolder">Folder URL</Label>
            <Input
              id="driveFolder"
              placeholder="https://drive.google.com/drive/folders/..."
              value={driveFolder}
              onChange={(e) => setDriveFolder(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Globe className="h-5 w-5 text-primary" />
            Salesforce
          </CardTitle>
          <CardDescription>Endpoint for expense submission</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="sfEndpoint">SFDC Endpoint URL</Label>
            <Input
              id="sfEndpoint"
              placeholder="https://your-instance.salesforce.com/services/..."
              value={sfEndpoint}
              onChange={(e) => setSfEndpoint(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ExternalLink className="h-5 w-5 text-primary" />
            Google Cloud Vision
          </CardTitle>
          <CardDescription>API key for OCR receipt scanning</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="apiKey">API Key</Label>
            <Input
              id="apiKey"
              type="password"
              placeholder="AIza..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Button onClick={handleSave} className="w-full" size="lg">
        Save Settings
      </Button>
    </div>
  );
};

export default SettingsPage;
