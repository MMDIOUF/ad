import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";

const IFIELD_URL = "https://ifield.ipsos.com/";

export default function CatiIField() {
  return (
    <div className="mx-auto max-w-screen-sm px-4 sm:px-6 lg:px-8 py-6">
      <Card className="shadow-card rounded-2xl">
        <CardHeader>
          <CardTitle>CATI IFIELD</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Accédez à la plateforme IFIELD pour vos opérations CATI.
          </p>
          <div>
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <a href={IFIELD_URL} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir IFIELD">
                <ExternalLink className="h-4 w-4 mr-2" /> Ouvrir IFIELD
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
