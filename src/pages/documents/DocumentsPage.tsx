import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import {
  FileText,
  Search,
  Filter,
  Upload,
  MoreVertical,
  Download,
  Trash2,
  Eye,
  Edit,
  FileSpreadsheet,
  FileImage,
  File,
  Plus,
  Folder,
} from "lucide-react";
import EmptyStateCard from "@/components/user/EmptyStateCard";

interface Document {
  id: string;
  name: string;
  type: string;
  size: string;
  folder: string;
  lastModified: string;
  owner: string;
  shared: boolean;
  ownerId?: string;
  contentDataUrl?: string;
}

const DocumentsPage = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showCreateFolderDialog, setShowCreateFolderDialog] = useState(false);
  const [newFolder, setNewFolder] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedDocumentType, setSelectedDocumentType] = useState("document");
  
  // Liste des dossiers disponibles
  const folders = ["Projets", "Rapports", "Templates", "Archives", "Partagés"];

  const getDocsKey = (uid: string) => `user_docs_${uid}`;

  // Charger les documents de l'utilisateur depuis localStorage
  useEffect(() => {
    let mounted = true;
    const load = () => {
      try {
        if (!user?.id) { setDocuments([]); setIsLoading(false); return; }
        const raw = localStorage.getItem(getDocsKey(user.id));
        const parsed = raw ? JSON.parse(raw) : [];
        if (mounted) setDocuments(Array.isArray(parsed) ? parsed : []);
      } catch {
        if (mounted) setDocuments([]);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [user?.id]);

  // Filtrer les documents
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = 
      searchQuery === "" || 
      doc.name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFolder = 
      selectedFolder === "all" || 
      doc.folder === selectedFolder;

    return matchesSearch && matchesFolder;
  });

  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  };

  const handleDownload = (doc: Document) => {
    if (!doc.contentDataUrl) {
      toast({
        title: "Contenu indisponible",
        description: "Ce document ne possède pas de contenu stocké localement.",
        variant: "destructive",
      });
      return;
    }
    const link = document.createElement("a");
    link.href = doc.contentDataUrl;
    link.download = doc.name;
    link.click();
  };

  // Gérer l'upload de fichiers
  const handleFileUpload = async () => {
    if (!selectedFile) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un fichier à télécharger.",
        variant: "destructive",
      });
      return;
    }

    let contentDataUrl: string | undefined;
    try {
      contentDataUrl = await readFileAsDataURL(selectedFile);
    } catch (err) {
      toast({
        title: "Erreur de lecture",
        description: "Impossible de lire le fichier sélectionné.",
        variant: "destructive",
      });
      return;
    }

    // Simuler un upload réussi
    const newDocument: Document = {
      id: `doc${documents.length + 1}`,
      name: selectedFile.name,
      type: selectedFile.name.split('.').pop() || "unknown",
      size: formatFileSize(selectedFile.size),
      folder: selectedFolder === "all" ? "Projets" : selectedFolder,
      lastModified: new Date().toISOString().split('T')[0],
      owner: user?.fullName || "Utilisateur",
      ownerId: user?.id,
      shared: false,
      contentDataUrl
    };

    const next = [newDocument, ...documents];
    setDocuments(next);
    // Persister pour cet utilisateur
    if (user?.id) {
      localStorage.setItem(getDocsKey(user.id), JSON.stringify(next));
    }
    
    toast({
      title: "Téléchargement réussi",
      description: `${selectedFile.name} a été téléchargé avec succès.`
    });
    
    setSelectedFile(null);
    setShowUploadDialog(false);
  };

  // Gérer la création de dossier
  const handleCreateFolder = () => {
    if (!newFolder.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir un nom de dossier valide.",
        variant: "destructive",
      });
      return;
    }

    // Ajouter le dossier à la liste (pour une démo simplifiée)
    toast({
      title: "Dossier créé",
      description: `Le dossier "${newFolder}" a été créé avec succès.`
    });
    
    setNewFolder("");
    setShowCreateFolderDialog(false);
  };

  // Obtenir l'icône de type de document
  const getDocumentIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "pdf":
        return <FileText className="h-6 w-6 text-red-500" />;
      case "xlsx":
      case "xls":
      case "csv":
        return <FileSpreadsheet className="h-6 w-6 text-green-600" />;
      case "jpg":
      case "jpeg":
      case "png":
      case "gif":
        return <FileImage className="h-6 w-6 text-blue-500" />;
      case "docx":
      case "doc":
        return <FileText className="h-6 w-6 text-blue-600" />;
      case "pptx":
      case "ppt":
        return <FileText className="h-6 w-6 text-orange-500" />;
      default:
        return <File className="h-6 w-6 text-gray-500" />;
    }
  };

  // Formatage de la taille du fichier
  const formatFileSize = (size: number): string => {
    if (size < 1024) {
      return `${size} B`;
    } else if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    } else if (size < 1024 * 1024 * 1024) {
      return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    } else {
      return `${(size / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    }
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Documents</h1>
          <p className="text-muted-foreground">Gérez vos documents et fichiers partagés</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={() => setShowCreateFolderDialog(true)}>
            <Folder className="h-4 w-4 mr-2" />
            Nouveau dossier
          </Button>
          <Button onClick={() => setShowUploadDialog(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Télécharger un fichier
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-10"
            placeholder="Rechercher un document..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={selectedFolder} onValueChange={setSelectedFolder}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Tous les dossiers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les dossiers</SelectItem>
            {folders.map((folder) => (
              <SelectItem key={folder} value={folder}>
                {folder}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <EmptyStateCard
          icon={<FileText className="h-10 w-10" />}
          title="Aucun document trouvé"
          description={
            searchQuery || selectedFolder !== "all"
              ? "Essayez de modifier vos critères de recherche ou sélectionnez un autre dossier."
              : "Vous n'avez pas encore de documents. Commencez par en télécharger un."
          }
          actionLabel={
            !(searchQuery || selectedFolder !== "all") ? "Télécharger un document" : undefined
          }
          onAction={
            !(searchQuery || selectedFolder !== "all") 
              ? () => setShowUploadDialog(true) 
              : undefined
          }
        />
      ) : (
        <Card>
          <CardHeader className="px-6 py-4">
            <CardTitle className="text-lg">Documents ({filteredDocuments.length})</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[400px]">Nom</TableHead>
                  <TableHead className="w-[120px]">Type</TableHead>
                  <TableHead className="w-[100px]">Taille</TableHead>
                  <TableHead className="w-[140px]">Dossier</TableHead>
                  <TableHead className="w-[140px]">Modifié le</TableHead>
                  <TableHead className="w-[120px]">Propriétaire</TableHead>
                  <TableHead className="text-center w-[80px]">Partagé</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDocuments.map((document) => (
                  <TableRow key={document.id} className="animate-fade-in">
                    <TableCell className="font-medium">
                      <div className="flex items-center">
                        {getDocumentIcon(document.type)}
                        <span className="ml-2 truncate" style={{ maxWidth: "300px" }}>
                          {document.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {document.type.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>{document.size}</TableCell>
                    <TableCell>{document.folder}</TableCell>
                    <TableCell>{document.lastModified}</TableCell>
                    <TableCell>{document.owner}</TableCell>
                    <TableCell className="text-center">
                      {document.shared ? "Oui" : "Non"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Actions</span>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            className="flex items-center cursor-pointer"
                            onSelect={() => handleDownload(document)}
                          >
                            <Download className="mr-2 h-4 w-4" /> Télécharger
                          </DropdownMenuItem>
                          <DropdownMenuItem className="flex items-center cursor-pointer">
                            <Eye className="mr-2 h-4 w-4" /> Visualiser
                          </DropdownMenuItem>
                          <DropdownMenuItem className="flex items-center cursor-pointer">
                            <Edit className="mr-2 h-4 w-4" /> Renommer
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="flex items-center cursor-pointer text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Dialogue d'upload de fichier */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Télécharger un document</DialogTitle>
            <DialogDescription>
              Sélectionnez un fichier à télécharger dans votre espace de documents.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="document-type" className="text-right">
                Type
              </Label>
              <Select
                value={selectedDocumentType}
                onValueChange={setSelectedDocumentType}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="document">Document</SelectItem>
                  <SelectItem value="spreadsheet">Feuille de calcul</SelectItem>
                  <SelectItem value="presentation">Présentation</SelectItem>
                  <SelectItem value="image">Image</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="folder" className="text-right">
                Dossier
              </Label>
              <Select
                value={selectedFolder === "all" ? "Projets" : selectedFolder}
                onValueChange={setSelectedFolder}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Sélectionner un dossier" />
                </SelectTrigger>
                <SelectContent>
                  {folders.map((folder) => (
                    <SelectItem key={folder} value={folder}>
                      {folder}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="file-upload" className="text-right">
                Fichier
              </Label>
              <div className="col-span-3">
                <Input
                  id="file-upload"
                  type="file"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSelectedFile(file);
                    }
                  }}
                />
              </div>
            </div>
            {selectedFile && (
              <div className="grid grid-cols-4 items-center gap-4">
                <div className="col-span-1"></div>
                <div className="col-span-3 text-sm">
                  <p className="font-medium">{selectedFile.name}</p>
                  <p className="text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleFileUpload}>Télécharger</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialogue de création de dossier */}
      <Dialog open={showCreateFolderDialog} onOpenChange={setShowCreateFolderDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Créer un nouveau dossier</DialogTitle>
            <DialogDescription>
              Entrez un nom pour le nouveau dossier.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="folder-name" className="text-right">
                Nom
              </Label>
              <Input
                id="folder-name"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                placeholder="Nom du dossier"
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateFolderDialog(false)}>
              Annuler
            </Button>
            <Button onClick={handleCreateFolder}>Créer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DocumentsPage;
