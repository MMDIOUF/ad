import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface EmptyStateCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Composant qui affiche un état vide avec une icône, un titre et une description
 * Utilisé pour les premières connexions ou les sections sans données
 */
export function EmptyStateCard({ 
  title, 
  description, 
  icon, 
  actionLabel, 
  onAction 
}: EmptyStateCardProps) {
  return (
    <Card className="w-full border-dashed bg-muted/20">
      <CardContent className="flex flex-col items-center justify-center py-10 px-6 text-center">
        <div className="rounded-full bg-muted p-3 mb-4">
          <div className="text-muted-foreground">
            {icon}
          </div>
        </div>
        <h3 className="text-lg font-semibold mb-1">{title}</h3>
        <p className="text-muted-foreground mb-4 max-w-sm">
          {description}
        </p>
        {actionLabel && onAction && (
          <Button 
            variant="outline" 
            onClick={onAction}
            className="mt-2"
          >
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default EmptyStateCard;
