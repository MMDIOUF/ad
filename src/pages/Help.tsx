import { useState } from "react";
import { Search, HelpCircle, MessageSquare, Mail, Phone, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqs = [
  {
    question: "Comment créer une nouvelle tâche ?",
    answer: "Pour créer une nouvelle tâche, cliquez sur le bouton 'Nouvelle tâche' en haut de la page des tâches. Remplissez les détails de la tâche et cliquez sur 'Créer'."
  },
  {
    question: "Comment modifier mon profil ?",
    answer: "Allez dans la section 'Paramètres' puis cliquez sur 'Mon compte'. Vous pourrez alors modifier vos informations personnelles."
  },
  {
    question: "Comment partager un document ?",
    answer: "Dans la section 'Documents', cliquez sur 'Téléverser' et sélectionnez le fichier à partager. Vous pourrez ensuite choisir les utilisateurs avec qui le partager."
  },
  {
    question: "Comment utiliser le calendrier ?",
    answer: "Le calendrier vous permet de visualiser vos événements et tâches. Cliquez sur une date pour voir les événements du jour ou faites glisser pour sélectionner une plage de dates."
  },
  {
    question: "Comment contacter le support ?",
    answer: "Vous pouvez nous contacter via le formulaire de contact dans la section 'Aide' ou par email à support@admin-ta.com."
  }
];

const contactMethods = [
  {
    icon: <MessageSquare className="h-5 w-5" />,
    title: "Chat en direct",
    description: "Discutez avec notre équipe en temps réel",
    action: "Ouvrir le chat"
  },
  {
    icon: <Mail className="h-5 w-5" />,
    title: "Email",
    description: "support@admin-ta.com",
    action: "Envoyer un email"
  },
  {
    icon: <Phone className="h-5 w-5" />,
    title: "Téléphone",
    description: "+33 1 23 45 67 89",
    action: "Appeler"
  }
];

export default function Help() {
  const [searchQuery, setSearchQuery] = useState("");
  
  const filteredFaqs = faqs.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Centre d'aide</h1>
        <p className="text-muted-foreground">
          Trouvez des réponses à vos questions ou contactez notre équipe de support
        </p>
      </div>

      <div className="relative max-w-2xl mx-auto">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher dans l'aide..."
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="space-y-6">
        <h2 className="text-2xl font-semibold">Questions fréquentes</h2>
        {filteredFaqs.length > 0 ? (
          <Accordion type="single" collapsible className="w-full space-y-2">
            {filteredFaqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg">
                <AccordionTrigger className="px-4 hover:no-underline">
                  <div className="flex items-center space-x-3">
                    <HelpCircle className="h-5 w-5 text-muted-foreground" />
                    <span className="text-left">{faq.question}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pt-0 pb-4">
                  <div className="pl-8">{faq.answer}</div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <div className="text-center py-8 border rounded-lg">
            <p className="text-muted-foreground">Aucun résultat trouvé pour "{searchQuery}"</p>
            <Button variant="ghost" className="mt-2" onClick={() => setSearchQuery('')}>
              Réinitialiser la recherche
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-6 pt-8">
        <h2 className="text-2xl font-semibold">Contactez-nous</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {contactMethods.map((method, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-center space-x-2">
                  <div className="p-2 rounded-full bg-primary/10">
                    {method.icon}
                  </div>
                  <CardTitle className="text-lg">{method.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">{method.description}</p>
                <Button variant="outline" className="w-full">
                  {method.action}
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="rounded-lg border bg-card text-card-foreground shadow-sm p-6 space-y-4">
        <h3 className="text-lg font-semibold">Vous ne trouvez pas ce que vous cherchez ?</h3>
        <p className="text-muted-foreground">
          Notre équipe est là pour vous aider. Envoyez-nous un message et nous vous répondrons dans les plus brefs délais.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 pt-2">
          <Input placeholder="Votre email" />
          <Input placeholder="Sujet" />
        </div>
        <Textarea 
          placeholder="Décrivez votre problème ou votre question..." 
          className="min-h-[120px]"
        />
        <div className="flex justify-end">
          <Button>Envoyer le message</Button>
        </div>
      </div>
    </div>
  );
}

// Composant Textarea personnalisé pour la zone de texte
function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
