import { useState } from "react";
import { Search, Plus, FileText, FileArchive, FileImage, FileVideo, File, MoreVertical, Download, Trash2, Share2, Folder, Star, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Document = {
  id: string;
  name: string;
  type: 'document' | 'spreadsheet' | 'presentation' | 'image' | 'video' | 'archive' | 'other';
  size: string;
  modified: string;
  starred: boolean;
  tags: string[];
};

const DocumentIcon = ({ type, className = "" }: { type: Document['type'], className?: string }) => {
  const iconMap = {
    document: <FileText className={className} />,
    spreadsheet: <File className={className} />,
    presentation: <File className={className} />,
    image: <FileImage className={className} />,
    video: <FileVideo className={className} />,
    archive: <FileArchive className={className} />,
    other: <File className={className} />
  };
  
  return iconMap[type] || iconMap.other;
};

export default function Documents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<string[]>(['Mes documents']);
  
  const documents: Document[] = [
    {
      id: "1",
      name: "Rapport annuel 2023.pdf",
      type: 'document',
      size: "2.4 MB",
      modified: "2023-10-15T14:30:00",
      starred: true,
      tags: ["rapport", "annuel", "important"]
    },
    {
      id: "2",
      name: "Présentation équipe.pptx",
      type: 'presentation',
      size: "5.1 MB",
      modified: "2023-10-10T09:15:00",
      starred: false,
      tags: ["présentation", "équipe"]
    },
    {
      id: "3",
      name: "Budget 2023.xlsx",
      type: 'spreadsheet',
      size: "1.8 MB",
      modified: "2023-10-05T16:45:00",
      starred: true,
      tags: ["budget", "finances", "important"]
    },
    {
      id: "4",
      name: "Logo entreprise.png",
      type: 'image',
      size: "350 KB",
      modified: "2023-09-28T11:20:00",
      starred: false,
      tags: ["logo", "marque"]
    },
    {
      id: "5",
      name: "Archive 2022.zip",
      type: 'archive',
      size: "45.2 MB",
      modified: "2023-01-15T10:00:00",
      starred: false,
      tags: ["archive", "ancien"]
    }
  ];

  const filteredDocuments = documents.filter(doc => 
    doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getFileType = (fileName: string): Document['type'] => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    
    if (['pdf', 'doc', 'docx', 'txt', 'rtf'].includes(extension || '')) return 'document';
    if (['xls', 'xlsx', 'csv'].includes(extension || '')) return 'spreadsheet';
    if (['ppt', 'pptx'].includes(extension || '')) return 'presentation';
    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(extension || '')) return 'image';
    if (['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(extension || '')) return 'video';
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension || '')) return 'archive';
    
    return 'other';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const toggleSelectFile = (id: string) => {
    setSelectedFiles(prev => 
      prev.includes(id) 
        ? prev.filter(fileId => fileId !== id)
        : [...prev, id]
    );
  };

  const toggleStar = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // Toggle star logic here
    console.log(`Toggling star for document ${id}`);
  };

  const navigateToFolder = (folderName: string) => {
    setCurrentPath(prev => [...prev, folderName]);
  };

  const navigateUp = () => {
    if (currentPath.length > 1) {
      setCurrentPath(prev => prev.slice(0, -1));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Documents</h2>
          <p className="text-muted-foreground">
            Gérez et partagez vos fichiers en toute simplicité
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" className="relative">
            <Upload className="mr-2 h-4 w-4" />
            Téléverser
            <input
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              multiple
              onChange={(e) => {
                // Handle file upload
                console.log("Files selected:", e.target.files);
              }}
            />
          </Button>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau dossier
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher des fichiers..."
            className="w-full pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" />
          Filtres
        </Button>
      </div>

      {/* Breadcrumb navigation */}
      <div className="flex items-center text-sm text-muted-foreground">
        {currentPath.map((folder, index) => (
          <div key={index} className="flex items-center">
            {index > 0 && <span className="mx-2">/</span>}
            <button 
              onClick={() => setCurrentPath(currentPath.slice(0, index + 1))}
              className={`hover:text-foreground ${index === currentPath.length - 1 ? 'font-medium text-foreground' : ''}`}
            >
              {folder}
            </button>
          </div>
        ))}
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">Tous les fichiers</TabsTrigger>
          <TabsTrigger value="recent">Récents</TabsTrigger>
          <TabsTrigger value="starred">Favoris</TabsTrigger>
          <TabsTrigger value="shared">Partagés</TabsTrigger>
          <TabsTrigger value="trash">Corbeille</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]"></TableHead>
                  <TableHead>Nom</TableHead>
                  <TableHead>Dernière modification</TableHead>
                  <TableHead>Taille</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDocuments.map((doc) => (
                  <TableRow 
                    key={doc.id} 
                    className={`cursor-pointer ${selectedFiles.includes(doc.id) ? 'bg-muted/50' : ''}`}
                    onClick={() => toggleSelectFile(doc.id)}
                  >
                    <TableCell>
                      <div className="flex items-center">
                        <DocumentIcon type={doc.type} className="h-5 w-5 text-blue-500" />
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{doc.name}</TableCell>
                    <TableCell>{formatDate(doc.modified)}</TableCell>
                    <TableCell>{doc.size}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {doc.tags.slice(0, 2).map((tag, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {doc.tags.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{doc.tags.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end space-x-1">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStar(doc.id, e);
                          }}
                          className="p-1 rounded-md hover:bg-muted"
                        >
                          <Star 
                            className={`h-4 w-4 ${doc.starred ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} 
                          />
                        </button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 p-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreVertical className="h-4 w-4" />
                              <span className="sr-only">Actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenuItem>
                              <Download className="mr-2 h-4 w-4" />
                              <span>Télécharger</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Share2 className="mr-2 h-4 w-4" />
                              <span>Partager</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600">
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Supprimer</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                
                {filteredDocuments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      Aucun document trouvé.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        
        <TabsContent value="recent">
          <div className="flex items-center justify-center rounded-md border border-dashed p-8">
            <div className="flex flex-col items-center gap-1 text-center">
              <File className="h-10 w-10 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">Aucun fichier récent</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Les fichiers que vous avez ouverts récemment apparaîtront ici.
              </p>
              <Button>Parcourir les fichiers</Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
      
      {selectedFiles.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-background border-t p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium">{selectedFiles.length} élément{selectedFiles.length > 1 ? 's' : ''} sélectionné{selectedFiles.length > 1 ? 's' : ''}</span>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm">
              <Download className="mr-2 h-4 w-4" />
              Télécharger
            </Button>
            <Button variant="outline" size="sm">
              <Share2 className="mr-2 h-4 w-4" />
              Partager
            </Button>
            <Button variant="outline" size="sm" className="text-red-600">
              <Trash2 className="mr-2 h-4 w-4" />
              Supprimer
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
