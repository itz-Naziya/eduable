import React, { useState, useEffect } from "react";
import SideNavbar from "@/components/SideNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, Search, BookOpen, MoreVertical, Clock, FileText, Users, Star, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { notebookAPI } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Notebook {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  subject?: string;
  last_modified: string;
  documents: any[];
  is_shared: boolean;
  is_starred: boolean;
}

const DashboardNew = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchNotebooks();
  }, []);

  const fetchNotebooks = async () => {
    try {
      setIsLoading(true);
      const data = await notebookAPI.getNotebooks();
      setNotebooks(data);
    } catch (error) {
      console.error("Failed to fetch notebooks:", error);
      toast.error("Failed to load notebooks");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateNotebook = async () => {
    try {
      setIsCreating(true);
      const notebook = await notebookAPI.createNotebook({
        title: `New Notebook ${new Date().toLocaleString()}`,
        description: "A new study session",
        subject: "General"
      });
      navigate(`/notebook?id=${notebook._id || notebook.id}`);
    } catch (error) {
      console.error("Failed to create notebook:", error);
      toast.error("Failed to create notebook");
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenNotebook = (notebook: Notebook) => {
    navigate(`/notebook?id=${notebook._id || notebook.id}`);
  };

  const handleDeleteNotebook = async (notebook: Notebook, e: React.MouseEvent) => {
    e.stopPropagation();
    const id = notebook._id || notebook.id;
    if (!id) return;

    if (!confirm(`Are you sure you want to delete "${notebook.title}"?`)) return;

    try {
      await notebookAPI.deleteNotebook(id);
      setNotebooks(prev => prev.filter(n => (n._id || n.id) !== id));
      toast.success("Notebook deleted");
    } catch (error) {
      console.error("Failed to delete notebook:", error);
      toast.error("Failed to delete notebook");
    }
  };

  const handleStarNotebook = async (notebook: Notebook, e: React.MouseEvent) => {
    e.stopPropagation();
    const id = notebook._id || notebook.id;
    if (!id) return;

    try {
      const updated = await notebookAPI.updateNotebook(id, {
        is_starred: !notebook.is_starred
      });
      setNotebooks(prev => prev.map(n =>
        (n._id || n.id) === id ? { ...n, is_starred: updated.is_starred } : n
      ));
    } catch (error) {
      console.error("Failed to update notebook:", error);
    }
  };

  const filteredNotebooks = notebooks.filter(notebook =>
    notebook.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    notebook.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    notebook.subject?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const subjectColors: Record<string, string> = {
    Science: "bg-green-100 text-green-700",
    History: "bg-amber-100 text-amber-700",
    Mathematics: "bg-blue-100 text-blue-700",
    English: "bg-purple-100 text-purple-700",
    Geography: "bg-teal-100 text-teal-700",
    General: "bg-gray-100 text-gray-700",
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diff = now.getTime() - date.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));

      if (days === 0) {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours === 0) {
          const minutes = Math.floor(diff / (1000 * 60));
          return minutes <= 1 ? "Just now" : `${minutes} minutes ago`;
        }
        return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
      } else if (days === 1) {
        return "Yesterday";
      } else if (days < 7) {
        return `${days} days ago`;
      } else if (days < 30) {
        const weeks = Math.floor(days / 7);
        return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
      } else {
        return date.toLocaleDateString();
      }
    } catch {
      return "Recently";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <SideNavbar position="top" />
      <div className="container mx-auto px-4 py-8" role="main" aria-label="Dashboard">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">My Notebooks</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Welcome back, {user?.full_name || "Student"}! Continue your learning journey.
          </p>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notebooks..."
              className="pl-10"
            />
          </div>
          <Button
            onClick={handleCreateNotebook}
            disabled={isCreating}
            className="gap-2"
          >
            {isCreating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                New Notebook
              </>
            )}
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-l-4 border-l-eduable-500 dark:bg-gray-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Total Notebooks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold dark:text-gray-100">{notebooks.length}</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500 dark:bg-gray-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold dark:text-gray-100">
                {notebooks.reduce((acc, n) => acc + (n.documents?.length || 0), 0)}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500 dark:bg-gray-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Shared
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold dark:text-gray-100">
                {notebooks.filter(n => n.is_shared).length}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-yellow-500 dark:bg-gray-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Starred
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold dark:text-gray-100">
                {notebooks.filter(n => n.is_starred).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-eduable-500" />
          </div>
        ) : (
          <>
            {/* Notebooks Grid */}
            {filteredNotebooks.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredNotebooks.map(notebook => {
                  const id = notebook._id || notebook.id || '';
                  return (
                    <Card
                      key={id}
                      className="hover:shadow-lg transition-shadow cursor-pointer dark:bg-gray-800"
                      onClick={() => handleOpenNotebook(notebook)}
                    >
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div className="flex-1 min-w-0">
                            <CardTitle className="flex items-center gap-2">
                              <BookOpen className="h-5 w-5 text-eduable-500 flex-shrink-0" />
                              <span className="truncate block">{notebook.title}</span>
                              {notebook.is_starred && (
                                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500 flex-shrink-0" />
                              )}
                            </CardTitle>
                            {notebook.description && (
                              <CardDescription className="mt-1 line-clamp-2">
                                {notebook.description}
                              </CardDescription>
                            )}
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 flex-shrink-0">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={(e) => handleStarNotebook(notebook, e as any)}>
                                {notebook.is_starred ? "Unstar" : "Star"}
                              </DropdownMenuItem>
                              <DropdownMenuItem>Share</DropdownMenuItem>
                              <DropdownMenuItem>Duplicate</DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={(e) => handleDeleteNotebook(notebook, e as any)}
                              >
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            {notebook.documents?.length || 0} docs
                          </div>
                          {notebook.is_shared && (
                            <div className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              Shared
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(notebook.last_modified)}
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          subjectColors[notebook.subject || "General"] || subjectColors.General
                        }`}>
                          {notebook.subject || "General"}
                        </span>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            ) : (
              /* Empty State */
              <div className="text-center py-12">
                <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  {searchQuery ? "No notebooks found" : "No notebooks yet"}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-4">
                  {searchQuery
                    ? "Try adjusting your search terms"
                    : "Create your first notebook to get started"}
                </p>
                {!searchQuery && (
                  <Button onClick={handleCreateNotebook} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Create Notebook
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardNew;