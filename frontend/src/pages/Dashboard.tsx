import React, { useState } from "react";
import SideNavbar from "@/components/SideNavbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, Search, BookOpen, MoreVertical, Clock, FileText, Users, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  // Placeholder notebook data
  const notebooks = [
    {
      id: "1",
      title: "Biology Chapter 5",
      description: "Cell structure and function",
      lastModified: "2 hours ago",
      documents: 3,
      shared: false,
      starred: true,
      subject: "Science"
    },
    {
      id: "2",
      title: "History Essay",
      description: "World War II causes and effects",
      lastModified: "1 day ago",
      documents: 5,
      shared: true,
      starred: false,
      subject: "History"
    },
    {
      id: "3",
      title: "Math Problem Set",
      description: "Quadratic equations practice",
      lastModified: "3 days ago",
      documents: 2,
      shared: false,
      starred: true,
      subject: "Mathematics"
    },
    {
      id: "4",
      title: "English Literature",
      description: "Shakespeare's Romeo and Juliet analysis",
      lastModified: "1 week ago",
      documents: 4,
      shared: true,
      starred: false,
      subject: "English"
    },
    {
      id: "5",
      title: "Chemistry Lab Report",
      description: "Acid-base titration experiment",
      lastModified: "2 weeks ago",
      documents: 1,
      shared: false,
      starred: false,
      subject: "Science"
    },
    {
      id: "6",
      title: "Geography Project",
      description: "Climate change impacts on coastal regions",
      lastModified: "3 weeks ago",
      documents: 6,
      shared: true,
      starred: true,
      subject: "Geography"
    }
  ];

  const filteredNotebooks = notebooks.filter(notebook =>
    notebook.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    notebook.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    notebook.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateNotebook = () => {
    navigate("/notebook");
  };

  const handleOpenNotebook = (id: string) => {
    navigate(`/notebook?id=${id}`);
  };

  const subjectColors: Record<string, string> = {
    Science: "bg-green-100 text-green-700",
    History: "bg-amber-100 text-amber-700",
    Mathematics: "bg-blue-100 text-blue-700",
    English: "bg-purple-100 text-purple-700",
    Geography: "bg-teal-100 text-teal-700",
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <SideNavbar position="top" />
      <div className="container mx-auto px-4 py-8" role="main" aria-label="Dashboard">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">My Notebooks</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your learning materials and study sessions</p>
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
          <Button onClick={handleCreateNotebook} className="gap-2">
            <Plus className="h-4 w-4" />
            New Notebook
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="border-l-4 border-l-eduable-500 dark:bg-gray-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Notebooks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold dark:text-gray-100">{notebooks.length}</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {notebooks.reduce((acc, n) => acc + n.documents, 0)}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Shared</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {notebooks.filter(n => n.shared).length}
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-yellow-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Starred</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {notebooks.filter(n => n.starred).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Notebooks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNotebooks.map(notebook => (
            <Card
              key={notebook.id}
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handleOpenNotebook(notebook.id)}
            >
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-eduable-500" />
                      {notebook.title}
                      {notebook.starred && (
                        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                      )}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {notebook.description}
                    </CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>Edit</DropdownMenuItem>
                      <DropdownMenuItem>Share</DropdownMenuItem>
                      <DropdownMenuItem>Duplicate</DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    {notebook.documents} docs
                  </div>
                  {notebook.shared && (
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      Shared
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {notebook.lastModified}
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${subjectColors[notebook.subject]}`}>
                  {notebook.subject}
                </span>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {filteredNotebooks.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchQuery ? "No notebooks found" : "No notebooks yet"}
            </h3>
            <p className="text-gray-500 mb-4">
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
      </div>
    </div>
  );
};

export default Dashboard;