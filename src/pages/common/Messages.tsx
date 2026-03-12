import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Inbox, Send, Trash2, Star, AlertCircle, Mail } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Messages = () => {
  // Données factices pour les messages
  const messages = [
    { 
      id: 1, 
      from: "support@ipsos.com", 
      subject: "Bienvenue sur la plateforme", 
      preview: "Merci d'avoir rejoint notre plateforme...", 
      read: true,
      starred: false,
      date: "10 min",
      folder: "inbox"
    },
    { 
      id: 2, 
      from: "admin@ipsos.com", 
      subject: "Mise à jour système", 
      preview: "Une mise à jour importante est prévue...", 
      read: false,
      starred: true,
      date: "1h",
      folder: "inbox"
    }
  ];

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold">Boîte de réception</h1>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <Mail className="mr-2 h-4 w-4" />
          Nouveau message
        </Button>
      </div>

      <Card className="h-[calc(100vh-7rem)]">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <div className="relative w-full max-w-md">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Rechercher des messages..."
                className="pl-8 w-full"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 h-full">
          <div className="flex h-full overflow-hidden">
            {/* Liste contacts / dossiers */}
            <div className="w-full md:w-72 lg:w-80 flex-shrink-0 border-r border-gray-200 bg-white flex flex-col overflow-hidden">
              <div className="space-y-1">
                <Button variant="ghost" className="w-full justify-start">
                  <Inbox className="mr-2 h-4 w-4" />
                  Boîte de réception
                  <span className="ml-auto bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs">
                    {messages.filter(m => m.folder === 'inbox').length}
                  </span>
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <Send className="mr-2 h-4 w-4" />
                  Envoyés
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <Star className="mr-2 h-4 w-4" />
                  Favoris
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <AlertCircle className="mr-2 h-4 w-4" />
                  Importants
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Corbeille
                </Button>
              </div>
            </div>

            {/* Liste des messages */}
            <div className="flex-1 border-r">
              <Tabs defaultValue="inbox" className="h-full flex flex-col">
                <div className="border-b">
                  <TabsList className="rounded-none bg-transparent p-0">
                    <TabsTrigger 
                      value="inbox" 
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none"
                    >
                      Boîte de réception
                    </TabsTrigger>
                    <TabsTrigger 
                      value="sent" 
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none"
                    >
                      Envoyés
                    </TabsTrigger>
                  </TabsList>
                </div>
                
                <TabsContent value="inbox" className="m-0 flex-1">
                  <div className="divide-y">
                    {messages.map((message) => (
                      <div 
                        key={message.id} 
                        className={`p-4 hover:bg-muted/50 cursor-pointer ${!message.read ? 'bg-blue-50' : ''}`}
                      >
                        <div className="flex items-start">
                          <div className="flex-shrink-0 pt-1">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                              {message.from.charAt(0).toUpperCase()}
                            </div>
                          </div>
                          <div className="ml-3 flex-1 min-w-0">
                            <div className="flex justify-between">
                              <p className={`text-sm font-medium ${!message.read ? 'text-primary' : 'text-foreground'}`}>
                                {message.from}
                              </p>
                              <div className="flex items-center text-xs text-muted-foreground">
                                <span>{message.date}</span>
                                <Button variant="ghost" size="icon" className="h-6 w-6 ml-1">
                                  <Star 
                                    className={`h-4 w-4 ${message.starred ? 'text-yellow-400 fill-yellow-400' : ''}`} 
                                  />
                                </Button>
                              </div>
                            </div>
                            <p className={`text-sm ${!message.read ? 'font-medium' : 'text-muted-foreground'}`}>
                              {message.subject}
                            </p>
                            <p className="text-sm text-muted-foreground truncate">
                              {message.preview}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                
                <TabsContent value="sent" className="m-0 p-4">
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Aucun message envoyé
                  </p>
                </TabsContent>
              </Tabs>
            </div>

            {/* Aperçu du message */}
            <div className="w-1/2 p-6">
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground">Sélectionnez un message</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Choisissez un message dans la liste pour le lire
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Messages;
