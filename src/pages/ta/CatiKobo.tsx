import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";

const KOBO_URL = "https://kf.kobotoolbox.org/";

export default function CatiKobo() {
  return (
    <div className="mx-auto max-w-screen-sm px-4 sm:px-6 lg:px-8 py-6">
      <Card className="shadow-card rounded-2xl">
        <CardHeader>
          <CardTitle>CATI KOBO</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Accédez à la plateforme KOBO pour vos opérations CATI.
          </p>
          <div>
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <a href={KOBO_URL} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir KOBO">
                <ExternalLink className="h-4 w-4 mr-2" /> Ouvrir KOBO
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
