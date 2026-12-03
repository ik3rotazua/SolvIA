using SolvIA.Shared;

var builder = WebApplication.CreateBuilder(args);
builder.AddServiceDefaults("Knowledge");

var app = builder.Build();
app.UseServiceDefaults();

app.Run();
